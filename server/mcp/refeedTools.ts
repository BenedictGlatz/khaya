/**
 * Refeed days for Claude (#446, ADR 0046): how many a cut has saved, and
 * taking them or taking them back, by the same rule as the sheet on Start.
 */
import { activeRefeedDays, addRefeed, canTakeRefeedDay, canTakeRefeedWeek, normalizeProfileSettings, refeedBalance } from '@core/calculations';
import type { RefeedPlan } from '@core/calculations';
import { MAX_SAVED_REFEED_DAYS, REFEED_DAYS_EARNED, REFEED_EARN_CUT_DAYS, REFEED_MAX_PER_WEEK } from '@core/constants';
import type { ISODate, UserProfile } from '@core/storage/types';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { defaultPhaseRange, readStoredDate } from '@core/utils/phaseDates';
import { ToolInputError, dateArgument, optionalDateArgument } from './toolInput';
import type { ToolArguments } from './toolInput';
import type { Tool } from './toolSchemas';
import { DATA_KEYS, WHOLE_ENTRY, readParts, writeParts } from './userRecords';
import type { ToolContext } from './userRecords';

// The cut's refeed plan, or null while refeed days are off or the user is in another phase.
const refeedPlan = (profile: UserProfile, today: ISODate): RefeedPlan | null => {
    const settings = normalizeProfileSettings(profile.settings);
    if (settings.refeedOn !== true || settings.goalPhase !== 'cut') return null;
    const fallback = defaultPhaseRange(fromLocalISODate(today));
    return {
        start: toLocalISODate(readStoredDate(settings.phaseStartDate, fallback.start)),
        end: toLocalISODate(readStoredDate(settings.phaseEndDate, fallback.end)),
        today,
        days: activeRefeedDays(settings),
    };
};

/** The refeed days as Claude reads them. */
export interface RefeedForClaude {
    savedDays: number;
    planned: ISODate[];
    cutDaysUntilNext: number;
}

/**
 * How many refeed days are saved and which are planned.
 * @param profile - The stored profile
 * @param today - The user's date
 * @returns The balance, or null while refeed days are off or the user is not in a cut
 */
export const refeedForClaude = (profile: UserProfile, today: ISODate): RefeedForClaude | null => {
    const plan = refeedPlan(profile, today);
    if (!plan) return null;
    const { saved, planned, cutDaysUntilNext } = refeedBalance(plan);
    return { savedDays: saved, planned, cutDaysUntilNext };
};

/**
 * set_refeed_days: makes a day or a whole week refeed days, or takes a day back.
 * @param context - Who is asking
 * @param args - `date`, and optional `wholeWeek`, `taken` and `today`
 * @returns What is saved and planned afterwards
 */
export const setRefeedDays = async (context: ToolContext, args: ToolArguments): Promise<unknown> => {
    const date = dateArgument(args, 'date');
    const today = optionalDateArgument(args, 'today') ?? toLocalISODate(new Date(context.now()));
    const wholeWeek = args.wholeWeek === true;

    const stored = (await readParts(context, DATA_KEYS.profile)).get(WHOLE_ENTRY);
    if (typeof stored !== 'object' || stored === null) throw new ToolInputError('There is no profile yet. The user sets it up in the app first.');
    const profile = stored as UserProfile;
    const plan = refeedPlan(profile, today);
    if (!plan) throw new ToolInputError('Refeed days only exist in a cut, once the user switched them on in Settings → Profile & goals.');

    let days: ISODate[];
    if (args.taken === false) {
        if (date < today) throw new ToolInputError('A refeed day that is over cannot be taken back.');
        days = plan.days.filter(day => day !== date);
    } else {
        const isAllowed = wholeWeek ? canTakeRefeedWeek(plan, date) : canTakeRefeedDay(plan, date);
        if (!isAllowed) {
            throw new ToolInputError(`That ${wholeWeek ? 'week' : 'day'} cannot be taken: it must lie ahead within the cut, not be taken already, and be saved up by then `
                + `(${wholeWeek ? `a week takes ${MAX_SAVED_REFEED_DAYS} saved days` : `at most ${REFEED_MAX_PER_WEEK} within 7 days`}). get_targets says what is saved.`);
        }
        days = addRefeed(plan.days, date, wholeWeek);
    }

    const updated: UserProfile = {
        ...profile,
        settings: { ...normalizeProfileSettings(profile.settings), refeedDays: days },
        updatedAt: new Date(context.now()).toISOString(),
    };
    await writeParts(context, DATA_KEYS.profile, new Map([[WHOLE_ENTRY, updated]]));
    return refeedForClaude(updated, today);
};

const DATE = { type: 'string', format: 'date' } as const;

/** The refeed tool, for the list in tools.ts. */
export const REFEED_TOOLS: readonly Tool[] = [
    {
        name: 'set_refeed_days',
        title: 'Take refeed days',
        description: `Makes a day of the cut a refeed day, eaten at maintenance with the extra as carbs, or takes one back. Every ${REFEED_EARN_CUT_DAYS} days of cut `
            + `earn ${REFEED_DAYS_EARNED}; up to ${MAX_SAVED_REFEED_DAYS} can be saved, at most ${REFEED_MAX_PER_WEEK} fall within 7 days, and ${MAX_SAVED_REFEED_DAYS} saved ones make a `
            + 'whole week. Each costs about a day of progress. Ask the user first, then fit the meals of those days to the new target '
            + '(check_plan_targets). Answers with what is saved and planned.',
        inputSchema: {
            type: 'object',
            properties: {
                date: { ...DATE, description: 'The day (YYYY-MM-DD), or the first day of the week.' },
                wholeWeek: { type: 'boolean', default: false, description: 'Take the seven days from `date`.' },
                taken: { type: 'boolean', default: true, description: 'false takes the day back.' },
                today: { ...DATE, description: "The user's date (YYYY-MM-DD), if known; else the server's." },
            },
            required: ['date'],
            additionalProperties: false,
        },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        run: setRefeedDays,
    },
];
