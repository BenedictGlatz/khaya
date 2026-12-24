// When the days of a plan come round: on weekdays, or one after the other in a rhythm (ADR 0059).
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { TrainingDay, TrainingSplit, Workout } from './types';

const DAYS_IN_WEEK = 7;
/** The most rest days after a training: with them it comes round a week later. */
export const MAX_REST_DAYS = 6;

/**
 * How many days a rhythm takes until it starts over.
 * @param split - The split
 * @returns Its trainings and rest days together
 */
export const cycleLength = (split: Pick<TrainingSplit, 'days'>): number =>
    split.days.reduce((total, day) => total + 1 + (day.restAfter ?? 0), 0);

/**
 * How often a day is trained in a week.
 * @param split - Its split
 * @param day - The day
 * @returns In a rhythm the average; else its weekdays, and once while it has none
 */
export const timesPerWeek = (split: Pick<TrainingSplit, 'days' | 'rhythm'>, day: TrainingDay): number =>
    (split.rhythm ? DAYS_IN_WEEK / cycleLength(split) : Math.max(1, day.weekdays?.length ?? 0));

/**
 * The split switched between weekdays and a rhythm. What was set for the other one is kept. A rhythm
 * without any rest day yet gets one at its end.
 * @param split - The split
 * @param rhythm - True for a rhythm
 * @returns A new split
 */
export const withRhythm = (split: TrainingSplit, rhythm: boolean): TrainingSplit => {
    const hasRest = split.days.some(day => day.restAfter !== undefined);
    const last = split.days.length - 1;
    const days = rhythm && !hasRest ? split.days.map((day, index) => (index === last ? { ...day, restAfter: 1 } : day)) : split.days;
    return { ...split, rhythm, days };
};

/**
 * The training whose turn it is in a rhythm. It goes by the last workout, so a training put off
 * moves all that follow, and one out of turn goes on from there.
 * @param split - The split
 * @param workouts - Every workout, the oldest first
 * @param today - Today
 * @returns The day and the date it is due, today when it was due before; null for a split without days
 */
export const nextInRhythm = (split: TrainingSplit, workouts: readonly Workout[], today: ISODate): { day: TrainingDay; date: ISODate } | null => {
    const last = [...workouts].reverse().find(workout => workout.endedAt !== null && split.days.some(day => day.id === workout.dayId));
    const lastIndex = split.days.findIndex(day => day.id === last?.dayId);
    const day = split.days[(lastIndex + 1) % split.days.length];
    if (!day) return null;
    const restAfter = split.days[lastIndex]?.restAfter ?? 0;
    const due = last ? toLocalISODate(addDays(fromLocalISODate(last.date), 1 + restAfter)) : today;
    return { day, date: due > today ? due : today };
};
