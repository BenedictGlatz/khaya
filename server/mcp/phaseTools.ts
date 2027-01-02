/**
 * set_phase: Claude switches the goal phase (bulk, cut, maintenance) and sets
 * its dates (#223), as the phase picker on Start does. The phase and its
 * dates live in the profile's settings, so the profile record is written back
 * whole; the answer gives the daily target before and after. A new phase drops
 * the smart target's change (#316), as in the app.
 */
import {
    GOAL_WEIGHT_LIMITS, OWN_PERCENT_LIMITS, changePhaseGoal, dailyTargets, isChangingPhase, judgePhaseGoal, normalizeGoalPhase, normalizeProfileSettings,
    phaseEndMoved, profileTdee, runningPhaseGoal, steadyWeight, switchPhase, weightFromPercent,
} from '@core/calculations';
import type { GoalPhase, PhaseGoal } from '@core/calculations';
import { DAYS_PER_WEEK } from '@core/constants';
import type { UserProfile, WeightHistory } from '@core/storage/types';
import { daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { currentBody } from './readTools';
import { ToolInputError, numberArgument, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { DATE } from './toolSchemas';
import type { Tool } from './toolSchemas';
import { loadRhythmDays } from './trainingRecords';
import { DATA_KEYS, WHOLE_ENTRY, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

const PHASES: readonly GoalPhase[] = ['bulk', 'cut', 'maintenance'];

const roundTo = (value: number, parts: number): number => Math.round(value * parts) / parts;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A calendar date as the app stores a phase date: a moment of that day. Noon
 * UTC falls on the same calendar day in every time zone from UTC-11 to UTC+11,
 * so the app reads the day back as given wherever the user is.
 * @param date - The day, YYYY-MM-DD
 * @returns The stored form
 */
export const phaseDateToStore = (date: string): string => `${date}T12:00:00.000Z`;

// A stored phase date as a calendar day, or null when there is none.
const storedDay = (stored: unknown): string | null => {
    if (typeof stored !== 'string') return null;
    const moment = new Date(stored);
    return Number.isNaN(moment.getTime()) ? null : toLocalISODate(moment);
};

// The goal Claude gave: a weight, a percentage, null to take it back, or undefined when it said nothing.
const goalArgument = (args: ToolArguments, phase: GoalPhase): PhaseGoal | null | undefined => {
    const given = ['goalWeight', 'goalPercent', 'resetGoal'].filter(name => args[name] !== undefined);
    if (given.length === 0) return undefined;
    if (given.length > 1) throw new ToolInputError('Give only one of "goalWeight", "goalPercent" and "resetGoal".');
    if (args.resetGoal !== undefined) return args.resetGoal === true ? null : undefined;
    if (!isChangingPhase(phase)) throw new ToolInputError('Maintenance has no goal of its own: it keeps the weight.');
    if (args.goalWeight !== undefined) return { kind: 'weight', weight: numberArgument(args, 'goalWeight', GOAL_WEIGHT_LIMITS) };
    return { kind: 'percent', percent: numberArgument(args, 'goalPercent', OWN_PERCENT_LIMITS[phase]) };
};

// A goal weight needs a start, days to reach it in, and the right direction.
const checkGoalWeight = (goalWeight: number, phase: GoalPhase, startWeight: number | null, endDay: string | null, today: Date): void => {
    if (startWeight === null) throw new ToolInputError('There is no weight to start from yet. The user logs one first.');
    if (!endDay || endDay <= toLocalISODate(today)) throw new ToolInputError('A goal weight needs an "end" after today.');
    if (phase === 'cut' ? goalWeight > startWeight : goalWeight < startWeight) {
        throw new ToolInputError(`A ${phase} from ${startWeight} kg cannot end at ${goalWeight} kg.`);
    }
};

/**
 * The goal of the running phase for Claude: what the user set, and how fast it is for the body.
 * @param profile - The profile
 * @param tdee - kcal a day on the average day, 0 when unknown
 * @returns `phaseGoal` with the goal, its pace and whether that is gentle, good or too fast; empty without a goal
 */
export const phaseGoalForClaude = (profile: UserProfile, tdee: number): { phaseGoal?: Record<string, unknown> } => {
    const running = runningPhaseGoal(profile.settings);
    if (!running) return {};
    const { goal, from, phase } = running;
    const end = storedDay(profile.settings.phaseEndDate);
    const weeks = end ? daysBetween(fromLocalISODate(from.date), fromLocalISODate(end)) / DAYS_PER_WEEK : 0;
    const goalWeight = goal.kind === 'weight' ? goal.weight : weightFromPercent({ startWeight: from.weight, weeks, tdee }, goal.percent, profile.kcalAdjustment ?? 0);
    const result = goalWeight === null ? null : judgePhaseGoal({ phase, startWeight: from.weight, goalWeight, weeks, tdee });
    const set = goal.kind === 'weight' ? { goalWeight: goal.weight } : { percentOfTdee: goal.percent };
    if (result?.kind !== 'judged') return { phaseGoal: { ...set, setOn: from.date } };
    const { reached, judgement, pace } = result;
    return {
        phaseGoal: {
            ...set, setOn: from.date, expectedEndWeight: roundTo(reached.goalWeight, 10), kgPerWeek: roundTo(reached.kgPerWeek, 100),
            percentOfBodyWeightPerWeek: roundTo(reached.percentPerWeek, 100), pace: judgement,
            ...(pace.isBeyondLimit ? { note: 'The goal asks for kcal the app does not plan, so the daily target stays at the limit and the weight will not be reached by the end.' } : {}),
        },
    };
};

/**
 * set_phase: switches the goal phase and, if given, its first and last day;
 * dates left out stay as they are, or are the planned ones when the phase was
 * planned next (#333), as when the phase is switched in the app. It can also give the phase a goal
 * of its own (#611): a weight by its end, or its calories in % of the TDEE.
 * @param context - Who is asking
 * @param args - `phase`, and optional `start` and `end` (YYYY-MM-DD) and one of `goalWeight`, `goalPercent` and `resetGoal`
 * @returns The phase, its dates and the daily calorie target before and after
 */
export const setPhase = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    if (typeof args.phase !== 'string' || !PHASES.includes(args.phase as GoalPhase)) {
        throw new ToolInputError(`"phase" must be one of ${PHASES.join(', ')}.`);
    }
    const phase = normalizeGoalPhase(args.phase);
    const start = optionalDateArgument(args, 'start');
    const end = optionalDateArgument(args, 'end');
    const goal = goalArgument(args, phase);

    const [profileParts, body, rhythm, history] = await Promise.all([
        readParts(context, DATA_KEYS.profile), currentBody(context), loadRhythmDays(context), readParts(context, DATA_KEYS.weightHistory),
    ]);
    const stored = profileParts.get(WHOLE_ENTRY);
    if (!isObject(stored)) throw new ToolInputError('There is no profile yet. The user sets it up in the app first.');
    const profile = stored as unknown as UserProfile;
    const settings = normalizeProfileSettings(profile.settings);
    const weight = body.weight ?? profile.weight ?? null;
    const today = new Date(context.now());
    // The weight a goal starts from, steadier than the latest weigh-in, as in the app.
    const startWeight = steadyWeight(Object.fromEntries(history) as WeightHistory, toLocalISODate(today)) ?? weight;

    // The phase planned next (#333) brings its own dates and its goal and leaves the plan, as in the app.
    const { changes, dates } = switchPhase(settings, phase, today, startWeight);
    const newStart = start ?? dates?.start ?? null;
    const newEnd = end ?? dates?.end ?? null;
    const startDay = newStart ?? storedDay(settings.phaseStartDate);
    const endDay = newEnd ?? storedDay(settings.phaseEndDate);
    if (startDay && endDay && endDay < startDay) throw new ToolInputError('The phase cannot end before it starts.');

    const switched = { ...settings, ...changes, ...(newStart ? { phaseStartDate: phaseDateToStore(newStart) } : {}), ...(newEnd ? { phaseEndDate: phaseDateToStore(newEnd) } : {}) };
    // A goal given here, or a goal weight whose phase got another end.
    const goalChanges = goal === undefined
        ? (end && end !== storedDay(settings.phaseEndDate) ? phaseEndMoved(switched, today, startWeight) : {})
        : changePhaseGoal(switched, goal, today, startWeight);
    const newSettings = { ...switched, ...goalChanges };
    if (goal?.kind === 'weight') checkGoalWeight(goal.weight, phase, startWeight, endDay, today);

    const updated: UserProfile = { ...profile, settings: newSettings, updatedAt: today.toISOString() };
    await writeParts(context, DATA_KEYS.profile, new Map([[WHOLE_ENTRY, updated]]));

    return {
        phase,
        previousPhase: settings.goalPhase,
        start: startDay,
        end: endDay,
        dailyCaloriesBefore: dailyTargets(profile, weight, settings.goalPhase, body.bodyFat, rhythm?.average).calories,
        dailyCaloriesAfter: dailyTargets(updated, weight, phase, body.bodyFat, rhythm?.average).calories,
        ...phaseGoalForClaude(updated, profileTdee(updated, weight, body.bodyFat, rhythm?.average)),
    };
};

/** The tool on the goal phase. */
export const PHASE_TOOLS: readonly Tool[] = [
    {
        name: 'set_phase',
        title: 'Switch the goal phase',
        description: 'Switches the goal phase between bulk, cut and maintenance, as the phase picker on Start does, and '
            + 'optionally sets its first and last day; dates left out stay. goalWeight or goalPercent gives this phase a goal of its '
            + 'own in place of the general percentage; it can also be called for the running phase. The daily targets follow at '
            + 'once; the answer gives the daily kcal before and after, and whether the pace is gentle, good or tooFast. Ask the '
            + 'user before switching or setting a goal, say what the target becomes, and say so when the pace is tooFast.',
        inputSchema: {
            type: 'object',
            properties: {
                phase: { type: 'string', enum: ['bulk', 'cut', 'maintenance'] },
                start: { ...DATE, description: 'The phase\'s first day (YYYY-MM-DD).' },
                end: { ...DATE, description: 'The phase\'s last day (YYYY-MM-DD).' },
                goalWeight: { type: 'number', description: 'Body weight in kg to reach by the last day; the calories follow from it. Not for maintenance.' },
                goalPercent: { type: 'number', description: 'Calories of this phase in % of the daily need, such as -20 for a cut or 10 for a bulk. Not for maintenance.' },
                resetGoal: { type: 'boolean', description: 'true: back to the general percentage of the settings.' },
            },
            required: ['phase'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: setPhase,
    },
];
