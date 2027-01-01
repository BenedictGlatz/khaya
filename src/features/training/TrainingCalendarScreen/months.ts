import type { ISODate } from '@core/storage/types';
import type { Workout } from '@core/training';
import { monthOf } from '@core/utils/months';

/**
 * How far back the calendar goes: to the month of the first training.
 * @param workouts - Every workout
 * @param today - Today
 * @returns The first day of that month; of this one while nothing was trained
 */
export const firstMonth = (workouts: readonly Pick<Workout, 'date'>[], today: ISODate): ISODate =>
    monthOf(workouts.reduce((first, { date }) => (date < first ? date : first), today));
