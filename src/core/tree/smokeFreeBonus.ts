// The one-time bonus after a smoke-free month (#568): the tree gets back what the last month with smoking would have given.
import type { DailyData, ISODate } from '@core/storage/types';
import { addDays, daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { MAX_POINTS_PER_DAY } from './stages';

/** So many whole days without smoking make the month. */
export const SMOKE_FREE_DAYS = 30;
/** From so many days with smoking in the month before on it was a habit that ended; a single evening would use the bonus up. */
export const LEAST_SMOKED_DAYS = 7;
/** The record of the tree's points that holds the bonus, beside the days. */
export const SMOKE_FREE_BONUS_ID = 'smokeFree';
/** The most the bonus can be. */
export const MAX_SMOKE_FREE_BONUS = SMOKE_FREE_DAYS * MAX_POINTS_PER_DAY;

type Days = Readonly<Record<ISODate, DailyData>>;

/**
 * The last day with smoking.
 * @param days - Every day's tracking data
 * @returns The day, or null when none was ever noted
 */
export const lastSmokedOn = (days: Days): ISODate | null =>
    Object.keys(days).filter(date => days[date]?.smokeFree === false).sort().at(-1) ?? null;

/**
 * How many whole days lie behind the last one with smoking.
 * @param days - Every day's tracking data
 * @param today - Today, which is not over yet
 * @returns The days, or null when smoking was never noted
 */
export const smokeFreeDays = (days: Days, today: ISODate): number | null => {
    const last = lastSmokedOn(days);
    return last === null ? null : Math.max(0, daysBetween(fromLocalISODate(last), fromLocalISODate(today)) - 1);
};

/**
 * The bonus a smoke-free month has earned.
 * @param days - Every day's tracking data
 * @param today - Today
 * @returns The points the days with smoking in the 30 days up to the last one would have given, or null without a bonus
 */
export const smokeFreeBonus = (days: Days, today: ISODate): number | null => {
    const last = lastSmokedOn(days);
    if (last === null || (smokeFreeDays(days, today) ?? 0) < SMOKE_FREE_DAYS) return null;
    const first = toLocalISODate(addDays(fromLocalISODate(last), 1 - SMOKE_FREE_DAYS));
    const smoked = Object.entries(days).filter(([date, day]) => date >= first && date <= last && day.smokeFree === false);
    if (smoked.length < LEAST_SMOKED_DAYS) return null;
    const missed = smoked.reduce((sum, [, { missedPoints }]) => sum + (typeof missedPoints === 'number' && missedPoints > 0 ? missedPoints : 0), 0);
    return missed > 0 ? Math.min(MAX_SMOKE_FREE_BONUS, Math.round(missed)) : null;
};
