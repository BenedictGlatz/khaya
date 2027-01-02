// What the AI chat costs in a month, and when its limit is passed (#613).
import { AI_LIMIT_DOLLARS } from '@core/constants';
import { updateAiSpending } from '@core/storage';
import type { AiSpending } from '@core/storage';
import { toLocalISODate } from '@core/utils/dates';

const MONTH_LENGTH = '2027-01'.length;
/** The smallest amount that is written. */
export const CENT = 0.01;

/**
 * The spending as it stands on a day: with a new month it starts at nothing, and only the limit stays.
 * @param spending - The spending as stored
 * @param day - The day
 * @returns The spending of the day's month
 */
export const spendingOn = (spending: AiSpending, day: Date): AiSpending => {
    const month = toLocalISODate(day).slice(0, MONTH_LENGTH);
    return spending.month === month ? spending : { limit: spending.limit, month, dollars: 0, hasUnpriced: false, hasWarned: false };
};

/**
 * Adds a turn.
 * @param spending - The spending as stored
 * @param dollars - What the turn cost, or null where the provider tells no prices: then nothing is added
 * @param day - The day of the turn
 * @returns The spending with the turn
 */
export const withTurn = (spending: AiSpending, dollars: number | null, day: Date): AiSpending => {
    const current = spendingOn(spending, day);
    return dollars === null ? { ...current, hasUnpriced: true } : { ...current, dollars: current.dollars + dollars };
};

/**
 * The limit, when the month is over it and nobody has said so yet.
 * @param spending - The spending of the month
 * @returns The limit in US dollars, or null when there is nothing to say
 */
export const limitToTell = ({ limit, dollars, hasWarned }: AiSpending): number | null =>
    (limit !== null && !hasWarned && dollars > limit ? limit : null);

/**
 * The next limit, one step up or down.
 * @param limit - The limit now, or null without one
 * @param direction - 1 for up, -1 for down
 * @returns The new limit; null below the smallest one
 */
export const stepLimit = (limit: number | null, direction: 1 | -1): number | null => {
    const next = (limit ?? 0) + direction * AI_LIMIT_DOLLARS.step;
    return next < AI_LIMIT_DOLLARS.step ? null : Math.min(next, AI_LIMIT_DOLLARS.max);
};

/**
 * Counts a turn, whatever its end: one that failed or was cancelled has cost something too.
 * @param dollars - What it cost, or null where the provider tells no prices
 * @returns The limit when it is passed and the user does not know yet, otherwise null
 */
export const countTurn = async (dollars: number | null): Promise<number | null> =>
    limitToTell(await updateAiSpending(spending => withTurn(spending, dollars, new Date())));

/** Notes that the user was told, so the chameleon says it once a month only. */
export const noteLimitTold = async (): Promise<void> => {
    await updateAiSpending(spending => ({ ...spendingOn(spending, new Date()), hasWarned: true }));
};

/**
 * Writes an amount, whole dollars without cents.
 * @param dollars - US dollars
 * @param language - The app's language
 * @returns The amount, such as '0,12 $' or '$2'
 */
export const formatDollars = (dollars: number, language: string): string =>
    dollars.toLocaleString(language, { style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2, maximumFractionDigits: 2 });

/**
 * Whether an amount is too small to be written in cents.
 * @param dollars - US dollars
 * @returns True for less than a cent, but not for nothing
 */
export const isBelowCent = (dollars: number): boolean => dollars > 0 && dollars < CENT;
