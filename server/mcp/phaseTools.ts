/**
 * set_phase: Claude switches the goal phase (bulk, cut, maintenance) and sets
 * its dates (#223), as the phase picker on Start does. The phase and its
 * dates live in the profile's settings, so the profile record is written back
 * whole; the answer gives the daily target before and after. A new phase drops
 * the smart target's change (#316), as in the app.
 */
import { dailyTargets, normalizeGoalPhase, normalizeProfileSettings, normalizeSmartTracker, resetTrackerChange, startPlannedPhase } from '@core/calculations';
import type { GoalPhase } from '@core/calculations';
import type { UserProfile } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';
import { currentBody } from './readTools';
import { ToolInputError, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import { loadRhythmDays } from './trainingRecords';
import { DATA_KEYS, WHOLE_ENTRY, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

const PHASES: readonly GoalPhase[] = ['bulk', 'cut', 'maintenance'];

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

/**
 * set_phase: switches the goal phase and, if given, its first and last day;
 * dates left out stay as they are, or are the planned ones when the phase was
 * planned next (#333), as when the phase is switched in the app.
 * @param context - Who is asking
 * @param args - `phase`, and optional `start` and `end` (YYYY-MM-DD)
 * @returns The phase, its dates and the daily calorie target before and after
 */
export const setPhase = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    if (typeof args.phase !== 'string' || !PHASES.includes(args.phase as GoalPhase)) {
        throw new ToolInputError(`"phase" must be one of ${PHASES.join(', ')}.`);
    }
    const phase = normalizeGoalPhase(args.phase);
    const start = optionalDateArgument(args, 'start');
    const end = optionalDateArgument(args, 'end');

    const [profileParts, body, rhythm] = await Promise.all([readParts(context, DATA_KEYS.profile), currentBody(context), loadRhythmDays(context)]);
    const stored = profileParts.get(WHOLE_ENTRY);
    if (!isObject(stored)) throw new ToolInputError('There is no profile yet. The user sets it up in the app first.');
    const profile = stored as unknown as UserProfile;
    const settings = normalizeProfileSettings(profile.settings);

    // The phase planned next (#333) brings its own dates and leaves the plan, as in the app.
    const started = startPlannedPhase(settings, phase, new Date(context.now()));
    const newStart = start ?? started?.start ?? null;
    const newEnd = end ?? started?.end ?? null;
    const startDay = newStart ?? storedDay(settings.phaseStartDate);
    const endDay = newEnd ?? storedDay(settings.phaseEndDate);
    if (startDay && endDay && endDay < startDay) throw new ToolInputError('The phase cannot end before it starts.');

    const newPhase = phase !== settings.goalPhase && settings.smartTracker !== undefined;
    const updated: UserProfile = {
        ...profile,
        settings: {
            ...settings,
            goalPhase: phase,
            ...(newPhase ? { smartTracker: resetTrackerChange(normalizeSmartTracker(settings.smartTracker)) } : {}),
            // Refeed days belong to their cut and expire with it (#446), as in the app.
            ...(phase !== settings.goalPhase && settings.refeedDays !== undefined ? { refeedDays: [] } : {}),
            ...(started ? { plannedPhases: started.plannedPhases } : {}),
            ...(newStart ? { phaseStartDate: phaseDateToStore(newStart) } : {}),
            ...(newEnd ? { phaseEndDate: phaseDateToStore(newEnd) } : {}),
        },
        updatedAt: new Date(context.now()).toISOString(),
    };
    await writeParts(context, DATA_KEYS.profile, new Map([[WHOLE_ENTRY, updated]]));

    const weight = body.weight ?? profile.weight ?? null;
    return {
        phase,
        previousPhase: settings.goalPhase,
        start: startDay,
        end: endDay,
        dailyCaloriesBefore: dailyTargets(profile, weight, settings.goalPhase, body.bodyFat, rhythm?.average).calories,
        dailyCaloriesAfter: dailyTargets(updated, weight, phase, body.bodyFat, rhythm?.average).calories,
    };
};
