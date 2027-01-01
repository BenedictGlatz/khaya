// The points for training and steps (#564).
import { MIN_PLANNED_TRAININGS, REGULAR_TRAINING_SHARE, TRAINING_REGULARITY_DAYS } from '@core/constants/dayScore';
import { DAYS_PER_WEEK } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { calendarDay, countUnits, plannedOn } from '@core/training';
import type { PlanVersion, Workout } from '@core/training';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { stepsProgress } from '@core/utils/steps';
import type { StepsDay } from '@core/utils/steps';
import { clampShare } from './scoreParts';
import type { PartResult } from './scoreParts';

/** What the points for movement are worked out from. */
export interface MovementDay {
    /** What was planned when, see `planHistory.ts`; empty without a plan. */
    planHistory: readonly PlanVersion[];
    /** Every workout. */
    workouts: readonly Workout[];
    /** What was walked and cycled; `NO_STEPS` when nothing is known, which gives no points. */
    steps: StepsDay;
    stepsGoal: number;
}

const daysFrom = (date: ISODate, first: number, count: number): ISODate[] =>
    Array.from({ length: count }, (_, index) => toLocalISODate(addDays(fromLocalISODate(date), first + index)));

/** How the plan was kept over the last four weeks (#556). */
export interface TrainingRegularity {
    /** Trainings done, at most as many as planned. */
    done: number;
    planned: number;
    /** The share done, 0 to 1. */
    share: number;
    /** How many more would have made it regular; 0 when it is. */
    missing: number;
    isRegular: boolean;
}

/**
 * How regularly the plan was kept up to a day. A workout beyond the plan makes up for a missed one, so that moving a training
 * costs nothing; more workouts than planned give nothing on top, as rest belongs to the plan.
 * @param date - The day
 * @param movement - The plan and the workouts
 * @returns How it was kept, or null with too few planned trainings to say so
 */
export const trainingRegularity = (date: ISODate, { planHistory, workouts }: Pick<MovementDay, 'planHistory' | 'workouts'>): TrainingRegularity | null => {
    const days = daysFrom(date, 1 - TRAINING_REGULARITY_DAYS, TRAINING_REGULARITY_DAYS)
        .filter(day => plannedOn(planHistory, day) !== null)
        .map(day => calendarDay(day, date, planHistory, workouts));
    const { done, planned } = countUnits(days, date);
    if (planned < MIN_PLANNED_TRAININGS) return null;
    const extra = days.reduce((sum, day) => sum + day.extra.length, 0);
    const counted = Math.min(planned, done + extra);
    // Rounded first: 0.8 times 5 must not ask for a fifth one over a rounding error.
    const needed = Math.ceil(Math.round(planned * REGULAR_TRAINING_SHARE * 100) / 100);
    return { done: counted, planned, share: counted / planned, missing: Math.max(0, needed - counted), isRegular: counted >= needed };
};

const regularTraining = (date: ISODate, movement: MovementDay): number => {
    const regularity = trainingRegularity(date, movement);
    return regularity ? clampShare(regularity.share / REGULAR_TRAINING_SHARE) : 1;
};

/**
 * How far the day's training went as planned.
 * @param date - The day
 * @param movement - The plan and the workouts
 * @returns The share of the day's trainings that were done, on a rest day how regularly the plan is kept; null without
 *   a plan, or with one that has nothing in the week ahead, such as one without weekdays
 */
export const trainingShare = (date: ISODate, movement: MovementDay): number | null => {
    const { planHistory, workouts } = movement;
    const hasTrainings = daysFrom(date, 0, DAYS_PER_WEEK).some(day => (plannedOn(planHistory, day) ?? []).length > 0);
    if (plannedOn(planHistory, date) === null || !hasTrainings) return null;
    const { done, planned } = countUnits([calendarDay(date, date, planHistory, workouts)], date);
    return planned > 0 ? done / planned : regularTraining(date, movement);
};

/**
 * What is known about training and steps. Without a plan the steps can give everything. The training never takes over
 * from the steps: on a rest day it would then give all the points for movement to somebody who did nothing.
 * @param date - The day
 * @param movement - The plan, the workouts and the steps
 * @returns The part and what it consists of
 */
export const activityResult = (date: ISODate, movement: MovementDay): PartResult => {
    const { walked, cycled } = stepsProgress(movement.steps, movement.stepsGoal);
    return {
        key: 'activity',
        parts: [
            { key: 'training', share: trainingShare(date, movement) },
            { key: 'steps', share: walked + cycled },
        ],
    };
};
