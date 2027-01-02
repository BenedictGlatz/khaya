/**
 * The rule Claude plans by (#242): every planned day reaches at least the
 * protein target and comes within PLAN_CALORIE_TOLERANCE kcal of the calorie
 * target. The targets are worked out as the app does; the check is
 * `checkDayAgainstTargets` from `@core/calculations`. Claude sees how each
 * day stands in get_week_plan, in check_plan_targets, and in the answer of
 * every tool that changes a day's meals, so it can fix a day before it says
 * the plan is done.
 */
import { activeActivityWeek, calculateAge, checkDayAgainstTargets, dailyTargets, normalizeProfileSettings, profileOnDay, profileTdee, readActivityHours, readDayTargets, readDayType, sugarFibreTargets } from '@core/calculations';
import type { DailyTargets, DayTargetCheck, DayType, GoalPhase } from '@core/calculations';
import { PLAN_CALORIE_TOLERANCE } from '@core/constants';
import type { RhythmDays } from '@core/training';
import type { ISODate, UserProfile } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { mealPrepsIn } from './mealPrepTools';
import { phaseGoalForClaude } from './phaseTools';
import { loadProfileRecord } from './profileRecord';
import { refeedForClaude } from './refeedTools';
import { MAX_PLAN_DAYS, getWeekPlan, currentBody } from './readTools';
import { dateArgument, numberArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { NO_ARGUMENTS } from './toolSchemas';
import type { Tool } from './toolSchemas';
import { loadRhythmDays } from './trainingRecords';
import { DATA_KEYS, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const DAYS_PER_WEEK = 7;
// How far get_targets names the days of a rhythm: this week and the next.
const RHYTHM_DAYS_AHEAD = 14;
const WEEKDAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
// A Sunday, to work out each weekday's targets from the seven days after it.
const ANY_SUNDAY = '2026-12-20';

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/** The user's targets and what they rest on. */
export interface UserTargets {
    goalPhase: GoalPhase;
    /** On the average day of the week. */
    targets: DailyTargets;
    /** On a given day: a past day's as they were then (ADR 0058); else it differs from the average only while the user's weekdays differ (#401). */
    targetsOn: (date: ISODate) => DailyTargets;
    /** The training plan's rhythm that decides the training and rest days (ADR 0060); null while the weekdays do or every day is the same. */
    rhythm: RhythmDays | null;
    /** The kind of each weekday from Sunday on, or null while a rhythm decides or every day is the same. */
    weekdayTypes: readonly DayType[] | null;
    /** The kcal the app's planner still colours as on target (Settings, per phase). */
    plannerCalorieTolerance: number;
    weight: number | null;
    /** Body fat in % the targets work from (#319), or null when there is no recent one. */
    bodyFat: number | null;
    profile: UserProfile | null;
    /** False: profile, weight or height is missing, so these are the app's fallback targets. */
    profileComplete: boolean;
}

/**
 * The day's targets in the user's goal phase, worked out exactly as the app does.
 * @param context - Who is asking
 * @returns The targets
 */
export const loadTargets = async (context: ToolContext): Promise<UserTargets> => {
    const today = toLocalISODate(new Date(context.now()));
    const [{ profile, history }, body, days, keptTargets, trainingRhythm] = await Promise.all([
        loadProfileRecord(context, today), currentBody(context), readParts(context, DATA_KEYS.dailyData), readParts(context, DATA_KEYS.dayTargets), loadRhythmDays(context),
    ]);
    const settings = normalizeProfileSettings(profile?.settings);
    const weight = body.weight ?? profile?.weight ?? null;
    const activityWeek = activeActivityWeek(profile);
    const rhythm = activityWeek ? trainingRhythm : null;
    const targetsOn = (date: ISODate): DailyTargets => {
        const kept = date < today ? readDayTargets(keptTargets.get(date)) : null;
        if (kept) return kept;
        const day = days.get(date);
        const changed = isObject(day) ? { type: readDayType(day.dayType), hours: readActivityHours(day.activityHours) } : {};
        // A day to come may lie in a phase planned after this one.
        const then = profile && profileOnDay(profile, date, history);
        return dailyTargets(then, weight, normalizeProfileSettings(then?.settings).goalPhase, body.bodyFat, { date, planned: rhythm?.typeOn(date), ...changed });
    };
    return {
        targetsOn,
        rhythm,
        weekdayTypes: rhythm ? null : activityWeek?.days ?? null,
        goalPhase: settings.goalPhase,
        targets: dailyTargets(profile, weight, settings.goalPhase, body.bodyFat, rhythm?.average),
        plannerCalorieTolerance: settings.rangeLimiters[settings.goalPhase],
        profile,
        weight,
        bodyFat: body.bodyFat,
        profileComplete: Boolean(profile && weight && profile.height),
    };
};

/**
 * get_targets: the day's targets, and the rule Claude plans by.
 * @param context - Who is asking
 * @returns The targets for Claude
 */
export const getTargets = async (context: ToolContext): Promise<unknown> => {
    const { goalPhase, targets, rhythm, weekdayTypes, plannerCalorieTolerance, weight, bodyFat, profileComplete, profile } = await loadTargets(context);
    // Each weekday's targets as planned, without a day the user changed or made a refeed day.
    const usual = profile && { ...profile, settings: { ...normalizeProfileSettings(profile.settings), refeedDays: [] } };
    const refeed = profile && refeedForClaude(profile, toLocalISODate(new Date(context.now())));
    const byWeekday = weekdayTypes?.map((dayType, weekday) => {
        const date = toLocalISODate(addDays(fromLocalISODate(ANY_SUNDAY), weekday));
        return { weekday: WEEKDAY_NAMES[weekday], dayType, ...dailyTargets(usual, weight, goalPhase, bodyFat, { date }) };
    });
    const now = new Date(context.now());
    const byDate = rhythm && Array.from({ length: RHYTHM_DAYS_AHEAD }, (_, ahead) => {
        const date = toLocalISODate(addDays(now, ahead));
        const planned = rhythm.typeOn(date);
        return { date, dayType: planned, ...dailyTargets(usual, weight, goalPhase, bodyFat, { date, planned }) };
    });
    // At most this much sugar and at least this much fibre (#567), for adults.
    const sugarFibre = sugarFibreTargets(targets.calories, calculateAge(profile?.birthday) || null);
    return {
        goalPhase,
        ...targets,
        ...(sugarFibre ? { sugarAtMost: sugarFibre.sugar, fibreAtLeast: sugarFibre.fibre } : {}),
        ...(byDate ? { byDate } : {}),
        ...(byWeekday ? { byWeekday } : {}),
        ...(refeed ? { refeed } : {}),
        ...(profile ? phaseGoalForClaude(profile, profileTdee(profile, weight, bodyFat, rhythm?.average)) : {}),
        calorieTolerance: PLAN_CALORIE_TOLERANCE,
        plannerCalorieTolerance,
        weight,
        bodyFat,
        profileComplete,
    };
};

// A day of get_week_plan, as far as the check needs it.
interface PlanDay {
    date: string;
    meals: Record<string, unknown[]>;
    total: { calories: number; protein: number };
    targetCheck?: DayTargetCheck;
}

const hasMeals = (day: PlanDay): boolean => Object.keys(day.meals).length > 0;

// The days of get_week_plan, each day with meals checked against the targets.
const checkedPlan = async (context: ToolContext, args: ToolArguments): Promise<PlanDay[]> => {
    const [plan, { targetsOn }] = await Promise.all([
        getWeekPlan(context, args) as Promise<{ days: PlanDay[] }>,
        loadTargets(context),
    ]);
    for (const day of plan.days) {
        if (hasMeals(day)) day.targetCheck = checkDayAgainstTargets(day.total, targetsOn(day.date), PLAN_CALORIE_TOLERANCE);
    }
    return plan.days;
};

const checkedDays = (context: ToolContext, start: string, days: number): Promise<PlanDay[]> =>
    checkedPlan(context, { start, days });

/**
 * get_week_plan with each planned day's `targetCheck`, and the meal preps covering its days.
 * @param context - Who is asking
 * @param args - As get_week_plan takes them
 * @returns The days for Claude
 */
export const getCheckedWeekPlan = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const days = await checkedPlan(context, args);
    const first = days[0]?.date;
    const last = days[days.length - 1]?.date;
    // The meal preps that cover any of these days, with what to cook (#241).
    const mealPreps = first && last ? await mealPrepsIn(context, first, last) : [];
    return { days, mealPreps };
};

/**
 * check_plan_targets: which planned days of a range meet the rule, and how
 * far off the others are.
 * @param context - Who is asking
 * @param args - `start` (YYYY-MM-DD) and `days` (1–31, default 7)
 * @returns The check for Claude
 */
export const checkPlanTargets = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const start = dateArgument(args, 'start');
    const days = Math.round(numberArgument(args, 'days', { min: 1, max: MAX_PLAN_DAYS, fallback: DAYS_PER_WEEK }));
    const [checked, { targets, targetsOn, rhythm, weekdayTypes }] = await Promise.all([checkedDays(context, start, days), loadTargets(context)]);

    const planned = checked.filter(hasMeals);
    const failingDays = planned.filter(day => !day.targetCheck?.meetsTargets).map(day => day.date);
    return {
        // While the weekdays differ, each day has a calorie target of its own and the rule names the average.
        rule: { calories: targets.calories, calorieTolerance: PLAN_CALORIE_TOLERANCE, proteinAtLeast: targets.protein },
        days: planned.map(day => ({
            date: day.date, calories: day.total.calories, protein: day.total.protein, ...day.targetCheck,
            // Named where the day's target is not the one of the rule.
            ...(rhythm || weekdayTypes || targetsOn(day.date).calories !== targets.calories ? { targetCalories: targetsOn(day.date).calories } : {}),
        })),
        emptyDays: checked.filter(day => !hasMeals(day)).map(day => day.date),
        failingDays,
        allPlannedDaysMeetTargets: failingDays.length === 0,
    };
};

// The tools that change a day's meals, and which days they change: their `date`,
// or for apply_preset the week from its `start`.
const CHANGED_DAYS: Record<string, (args: ToolArguments) => { start: string; days: number }> = {
    set_meal: args => ({ start: dateArgument(args, 'date'), days: 1 }),
    clear_meal: args => ({ start: dateArgument(args, 'date'), days: 1 }),
    tune_meal: args => ({ start: dateArgument(args, 'date'), days: 1 }),
    add_one_off_meal: args => ({ start: dateArgument(args, 'date'), days: 1 }),
    make_dish_from_one_off: args => ({ start: dateArgument(args, 'date'), days: 1 }),
    apply_preset: args => ({ start: dateArgument(args, 'start'), days: DAYS_PER_WEEK }),
};

/**
 * The tools with the target check added where it helps Claude: get_week_plan
 * checks each planned day, and every tool that changes a day's meals answers
 * with how the changed days now stand (`targetCheck`).
 * @param tools - The tools as defined
 * @returns The same tools, some of them running with the check
 */
export const withTargetChecks = (tools: readonly Tool[]): Tool[] => tools.map(tool => {
    if (tool.name === 'get_week_plan') return { ...tool, run: getCheckedWeekPlan };
    const changedDays = CHANGED_DAYS[tool.name];
    if (!changedDays) return tool;
    const run = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
        const result = await tool.run(context, args);
        if (!isObject(result)) return result;
        const { start, days } = changedDays(args);
        const checked = await checkedDays(context, start, days);
        const targetCheck = checked.filter(hasMeals).map(day => ({ date: day.date, calories: day.total.calories, protein: day.total.protein, ...day.targetCheck }));
        return { ...result, targetCheck };
    };
    return { ...tool, run };
});

/** The target tools, in the order `tools/list` returns them. */
export const TARGET_TOOLS: readonly Tool[] = [
    {
        name: 'get_targets',
        title: 'Daily targets',
        description: 'The user\'s daily calorie target (kcal) and protein, carb and fat targets (g) in their current goal '
            + 'phase (bulk, cut or maintenance). The macro targets are minimums: protein and fat come from the '
            + 'fat-free mass when a recent body fat (`bodyFat`, %) is known, else from the body weight, carbs are the recommended minimum the calories leave room for, and the rest of the calories may '
            + 'come from any of them. Plan every day to reach at least the protein target and to come within '
            + '`calorieTolerance` kcal of the calorie target, either way. `plannerCalorieTolerance` is only how the app '
            + 'colours a day. The calorie target already holds the change of the app\'s smart calorie target, which '
            + 'follows the weight trend. With `byWeekday` the user\'s weekdays differ (training, rest or normal): plan each '
            + 'day by its own targets there; the ones at the top are the average day. With `byDate` the rhythm of the training plan decides '
            + 'the training and rest days instead: plan by the targets of each date. check_plan_targets knows a day the user '
            + 'changed. `sugarAtMost` (all sugar, grows with the calories) and `fibreAtLeast` are in g; raise fibre slowly. With `refeed` the user earns refeed days in the cut (set_refeed_days); on the `planned` ones the target is '
            + 'maintenance, the extra as carbs, and check_plan_targets names it.',
        inputSchema: NO_ARGUMENTS,
        annotations: { readOnlyHint: true },
        run: getTargets,
    },
    {
        name: 'check_plan_targets',
        title: 'Check the plan against the targets',
        description: 'Checks every planned day of a range against the rule: protein at least the target, kcal within '
            + `${PLAN_CALORIE_TOLERANCE} of the target. For each planned day its kcal and protein, how many kcal it is off `
            + '(negative: too little) and how many grams of protein are missing; the failing days; the days with no meals. '
            + 'Call it before saying a plan is done, and fix each failing day.',
        inputSchema: {
            type: 'object',
            properties: {
                start: { type: 'string', format: 'date', description: 'The first day, YYYY-MM-DD; for a week, its start from get_planner_weeks.' },
                days: { type: 'integer', minimum: 1, maximum: MAX_PLAN_DAYS, default: DAYS_PER_WEEK, description: 'How many days.' },
            },
            required: ['start'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: true },
        run: checkPlanTargets,
    },
];
