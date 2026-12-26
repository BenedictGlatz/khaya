// Turning the months of the training calendar. A month is named by its first day.
import type { ISODate } from '@core/storage/types';
import type { Workout } from '@core/training';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';

/**
 * A month some months away.
 * @param date - Any date of a month
 * @param months - How many months later, or earlier when negative
 * @returns The first day of that month
 */
export const monthsFrom = (date: ISODate, months: number): ISODate => {
    const day = fromLocalISODate(date);
    return toLocalISODate(new Date(day.getFullYear(), day.getMonth() + months, 1));
};

/**
 * The month of a date.
 * @param date - The date
 * @returns The first day of its month
 */
export const monthOf = (date: ISODate): ISODate => monthsFrom(date, 0);

/**
 * How far back the calendar goes: to the month of the first training.
 * @param workouts - Every workout
 * @param today - Today
 * @returns The first day of that month; of this one while nothing was trained
 */
export const firstMonth = (workouts: readonly Pick<Workout, 'date'>[], today: ISODate): ISODate =>
    monthOf(workouts.reduce((first, { date }) => (date < first ? date : first), today));
