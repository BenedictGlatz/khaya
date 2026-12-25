// Which training belongs to which day (ADR 0057, ADR 0059).
import type { ISODate } from '@core/storage/types';
import { weekdayOf } from '@core/utils/weekdays';
import { nextInRhythm } from './schedule';
import type { TrainingDay, TrainingSplit, Workout } from './types';

const DAYS_IN_WEEK = 7;

/** What a day holds for the training card on Start. */
export type TodaysTraining =
    /** There is no plan. */
    | { kind: 'none' }
    /** No day of the plan has a weekday. */
    | { kind: 'unassigned' }
    | { kind: 'rest'; next: TrainingDay; nextWeekday: number }
    | { kind: 'planned'; day: TrainingDay }
    | { kind: 'underWay'; name: string }
    /** `quickId`: the workout, when it was logged with one tap, which another takes back. */
    | { kind: 'done'; name: string; quickId: string | null };

/**
 * The split trained at the moment.
 * @param splits - Every split
 * @param activeId - The chosen one; it may have been deleted on another device
 * @returns The chosen split, else the first, or null when there is none
 */
export const activeSplitOf = (splits: readonly TrainingSplit[], activeId: string | null): TrainingSplit | null =>
    splits.find(split => split.id === activeId) ?? splits[0] ?? null;

/**
 * The day of a split trained on a weekday.
 * @param split - The split
 * @param weekday - The weekday as a `Date.getDay()` number
 * @returns The day, or undefined on a rest day
 */
export const trainingDayOn = (split: TrainingSplit, weekday: number): TrainingDay | undefined =>
    split.days.find(day => day.weekdays?.includes(weekday));

/**
 * What a day holds: the workout under way or done counts more than the plan.
 * @param split - The split trained at the moment, or null without one
 * @param workouts - Every workout, the oldest first
 * @param openWorkout - The workout under way, or null
 * @param today - The day
 * @returns See {@link TodaysTraining}
 */
export const todaysTraining = (split: TrainingSplit | null, workouts: readonly Workout[], openWorkout: Workout | null, today: ISODate): TodaysTraining => {
    if (openWorkout) return { kind: 'underWay', name: openWorkout.dayName };
    const done = [...workouts].reverse().find(workout => workout.endedAt !== null && workout.date === today);
    if (done) return { kind: 'done', name: done.dayName, quickId: done.quick ? done.id : null };
    if (!split || split.days.length === 0) return { kind: 'none' };

    if (split.rhythm) {
        const next = nextInRhythm(split, today);
        if (!next) return { kind: 'none' };
        return next.date === today ? { kind: 'planned', day: next.day } : { kind: 'rest', next: next.day, nextWeekday: weekdayOf(next.date) };
    }
    const weekday = weekdayOf(today);
    const day = trainingDayOn(split, weekday);
    if (day) return { kind: 'planned', day };
    for (let ahead = 1; ahead < DAYS_IN_WEEK; ahead++) {
        const nextWeekday = (weekday + ahead) % DAYS_IN_WEEK;
        const next = trainingDayOn(split, nextWeekday);
        if (next) return { kind: 'rest', next, nextWeekday };
    }
    return { kind: 'unassigned' };
};
