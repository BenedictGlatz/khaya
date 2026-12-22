import type { ISODate } from '@core/storage/types';
import { fromLocalISODate } from './dates';

const DAYS_IN_WEEK = 7;

/**
 * Makes a stored list of weekdays safe to use.
 * @param stored - Whatever was stored, possibly nothing
 * @returns The weekdays as `Date.getDay()` numbers (0 = Sunday), each once, in order
 */
export const readWeekdays = (stored: unknown): number[] => {
    const weekdays: number[] = [];
    for (let weekday = 0; weekday < DAYS_IN_WEEK; weekday++) {
        if (Array.isArray(stored) && stored.includes(weekday)) weekdays.push(weekday);
    }
    return weekdays;
};

/**
 * Adds a weekday to a list, or takes it out when it is there.
 * @param weekdays - The weekdays, as {@link readWeekdays} gives them
 * @param weekday - The weekday to switch
 * @returns The new list, in order
 */
export const toggleWeekday = (weekdays: readonly number[], weekday: number): number[] =>
    readWeekdays(weekdays.includes(weekday) ? weekdays.filter(day => day !== weekday) : [...weekdays, weekday]);

/**
 * The weekday of a date.
 * @param date - The day, as 'YYYY-MM-DD'
 * @returns Its `Date.getDay()` number, 0 = Sunday
 */
export const weekdayOf = (date: ISODate): number => fromLocalISODate(date).getDay();
