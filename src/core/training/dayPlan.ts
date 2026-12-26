// The trainings of one calendar day: up to four, in a fixed order, and which of them are done.
import type { ISODate } from '@core/storage/types';
import { readWeekdays, weekdayOf } from '@core/utils/weekdays';
import { rhythmGroups, rhythmStepOn } from './schedule';
import { MAX_UNITS_PER_DAY } from './types';
import type { TrainingDay, TrainingSplit, Workout } from './types';

/**
 * The trainings of a weekday.
 * @param split - The split
 * @param weekday - The weekday as a `Date.getDay()` number
 * @returns At most {@link MAX_UNITS_PER_DAY}, in the user's order; none on a rest day
 */
export const unitsOnWeekday = (split: Pick<TrainingSplit, 'days' | 'unitOrder'>, weekday: number): TrainingDay[] => {
    const order = split.unitOrder?.[weekday] ?? [];
    // One that is not in the order yet comes last, as in the plan.
    const placeOf = (day: TrainingDay): number => (order.includes(day.id) ? order.indexOf(day.id) : order.length);
    return split.days
        .filter(day => day.weekdays?.includes(weekday))
        .sort((one, other) => placeOf(one) - placeOf(other))
        .slice(0, MAX_UNITS_PER_DAY);
};

/**
 * The trainings a split has for a date.
 * @param split - The split
 * @param date - The date
 * @returns The trainings in their order; none on a rest day
 */
export const unitsOn = (split: TrainingSplit, date: ISODate): TrainingDay[] => {
    if (!split.rhythm) return unitsOnWeekday(split, weekdayOf(date));
    const step = rhythmStepOn(split, date);
    return step?.rest === 0 ? [step.day, ...(step.also ?? [])] : [];
};

/**
 * The split with other trainings on a weekday.
 * @param split - The split
 * @param weekday - The weekday as a `Date.getDay()` number
 * @param dayIds - The trainings in their order; more than {@link MAX_UNITS_PER_DAY} are cut off, none make it a rest day
 * @returns A new split
 */
export const withUnitsOn = (split: TrainingSplit, weekday: number, dayIds: readonly string[]): TrainingSplit => {
    const chosen = dayIds.slice(0, MAX_UNITS_PER_DAY);
    const days = split.days.map(day => {
        const others = (day.weekdays ?? []).filter(other => other !== weekday);
        return { ...day, weekdays: readWeekdays(chosen.includes(day.id) ? [...others, weekday] : others) };
    });
    return { ...split, days, unitOrder: { ...split.unitOrder, [weekday]: chosen } };
};

/**
 * The split of a rhythm with a training moved onto the same calendar day as the one before it, or onto its own.
 * @param split - The split
 * @param dayId - The training
 * @param isSame - True for the same day
 * @returns A new split; the same one when that day is full or there is none before
 */
export const withSameDay = (split: TrainingSplit, dayId: string, isSame: boolean): TrainingSplit => {
    const index = split.days.findIndex(day => day.id === dayId);
    const day = split.days[index];
    if (!day || index === 0) return split;
    const { sameDay: _sameDay, restAfter: _restAfter, ...alone } = day;
    if (!isSame) return { ...split, days: split.days.map(other => (other.id === dayId ? alone : other)) };
    const before = split.days[index - 1];
    const group = rhythmGroups(split.days).find(units => units.some(unit => unit.id === before?.id));
    if (!group || group.length >= MAX_UNITS_PER_DAY) return split;
    // Its rest days are the group's from now on.
    const lead = { ...group[0], restAfter: Math.max(group[0].restAfter ?? 0, day.restAfter ?? 0) };
    const days = split.days.map((other): TrainingDay => {
        if (other.id === lead.id) return lead;
        return other.id === dayId ? { ...alone, sameDay: true } : other;
    });
    return { ...split, days };
};

/** One training of a day, and the workout that did it. */
export interface DayUnit {
    day: Pick<TrainingDay, 'id' | 'name'>;
    /** Null while it is not done. */
    workout: Workout | null;
}

/**
 * Which trainings of a day are done. A workout counts for its own training first; one of another training fills
 * the next open one, so that swapping two days is not held against anyone.
 * @param units - The day's trainings
 * @param workouts - Every workout
 * @param date - The day
 * @returns The trainings with the workouts that did them
 */
export const doneUnits = (units: readonly Pick<TrainingDay, 'id' | 'name'>[], workouts: readonly Workout[], date: ISODate): DayUnit[] => {
    const left = workouts.filter(workout => workout.date === date && workout.endedAt !== null);
    const take = (matches: (workout: Workout) => boolean): Workout | null => {
        const index = left.findIndex(matches);
        return index < 0 ? null : left.splice(index, 1)[0] ?? null;
    };
    const own = units.map(day => ({ day, workout: take(workout => workout.dayId === day.id) }));
    return own.map(unit => (unit.workout ? unit : { ...unit, workout: take(() => true) }));
};
