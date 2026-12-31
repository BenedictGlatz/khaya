// The percent cycle of an exercise (#529, ADR 0077): its weeks go by the calendar, and a new calculation max is only ever suggested.
import type { ISODate } from '@core/storage/types';
import { addDays, daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { progressionOf, roundWeight } from './progression';
import type { PercentProgression, PlannedExercise, Workout } from './types';

const DAYS_PER_WEEK = 7;

const plusWeeks = (date: ISODate, weeks: number): ISODate => toLocalISODate(addDays(fromLocalISODate(date), weeks * DAYS_PER_WEEK));

/** Where a percent cycle is on a day. */
export interface CycleWeek {
    /** From 1; the deload week comes after the last one of the cycle. */
    week: number;
    isDeload: boolean;
    /** The percentage of the calculation max. */
    percent: number;
    /** The weight, rounded; 0 without a calculation max. */
    kg: number;
    /** The first day of the running cycle. */
    cycleStart: ISODate;
    /** The first day of this week. */
    weekStart: ISODate;
    /** Whether this week is done once more. */
    isRepeated: boolean;
    /** Whether a new cycle began and its calculation max is not confirmed yet. */
    isMaxDue: boolean;
}

/**
 * The week of a percent cycle on a day. Weeks without a training count too.
 * @param cycle - The cycle
 * @param date - The day; one before the cycle counts as its first week
 * @returns See {@link CycleWeek}
 */
export const cycleWeekOf = (cycle: PercentProgression, date: ISODate): CycleWeek => {
    const calendarWeeks = Math.max(0, Math.floor(daysBetween(fromLocalISODate(cycle.from), fromLocalISODate(date)) / DAYS_PER_WEEK));
    const weekStart = plusWeeks(cycle.from, calendarWeeks);
    const isOnceMore = cycle.repeated !== undefined && cycle.repeated >= cycle.from && cycle.repeated < weekStart;
    const counted = isOnceMore ? calendarWeeks - 1 : calendarWeeks;
    const length = cycle.weeks + 1;
    const week = (counted % length) + 1;
    const isDeload = week > cycle.weeks;
    const percent = isDeload ? cycle.start : cycle.start + cycle.increase * (week - 1);
    return {
        week,
        isDeload,
        percent,
        kg: roundWeight((cycle.max * percent) / 100, cycle.rounding),
        cycleStart: plusWeeks(weekStart, 1 - week),
        weekStart,
        isRepeated: cycle.repeated === weekStart,
        isMaxDue: counted >= length,
    };
};

/**
 * The percentage of the last week before the deload. Above 100 it is more than the calculation max.
 * @param cycle - The cycle
 * @returns The percentage
 */
export const highestPercentOf = ({ start, increase, weeks }: PercentProgression): number => start + increase * (weeks - 1);

// The cycle counted so that the day falls in the given week. One whose max is still to be confirmed stays that way unless it now is.
const placed = (cycle: PercentProgression, date: ISODate, week: number, isMaxDue: boolean): PercentProgression => {
    const { repeated, ...others } = cycle;
    const { weekStart } = cycleWeekOf(cycle, date);
    const weeksBefore = week - 1 + (isMaxDue ? cycle.weeks + 1 : 0);
    return { ...others, from: plusWeeks(weekStart, -weeksBefore), ...(repeated === weekStart ? { repeated } : {}) };
};

/**
 * The cycle moved so that a day falls in another of its weeks: back after an illness, or to the first one to start again.
 * @param cycle - The cycle
 * @param week - The week, from 1; one more than the cycle has is the deload week
 * @param date - The day
 * @returns A new cycle
 */
export const withCycleWeek = (cycle: PercentProgression, week: number, date: ISODate): PercentProgression => {
    const { repeated: _repeated, ...moved } = placed(cycle, date, Math.min(cycle.weeks + 1, Math.max(1, week)), cycleWeekOf(cycle, date).isMaxDue);
    return moved;
};

/**
 * The cycle with the week of a day done once more in the week after it, or not.
 * @param cycle - The cycle
 * @param isRepeated - Whether to repeat it
 * @param date - The day
 * @returns A new cycle
 */
export const withWeekRepeated = (cycle: PercentProgression, isRepeated: boolean, date: ISODate): PercentProgression => {
    const { week, weekStart } = cycleWeekOf(cycle, date);
    const moved = withCycleWeek(cycle, week, date);
    return isRepeated ? { ...moved, repeated: weekStart } : moved;
};

/**
 * The cycle with another number of weeks. The week of the day stays, as far as the new cycle has it.
 * @param cycle - The cycle
 * @param weeks - The weeks before the deload week
 * @param date - The day
 * @returns A new cycle
 */
export const withCycleLength = (cycle: PercentProgression, weeks: number, date: ISODate): PercentProgression => {
    const { week, isDeload, isMaxDue, weekStart, isRepeated } = cycleWeekOf(cycle, date);
    const next = isDeload ? weeks + 1 : Math.min(week, weeks);
    const weeksBefore = next - 1 + (isMaxDue ? weeks + 1 : 0);
    const { repeated: _repeated, ...others } = cycle;
    return { ...others, weeks, from: plusWeeks(weekStart, -weeksBefore), ...(isRepeated ? { repeated: weekStart } : {}) };
};

/**
 * The cycle with a calculation max the user gave or confirmed, the same one included.
 * @param cycle - The cycle
 * @param max - The calculation max in kg
 * @param date - The day
 * @returns A new cycle, whose max is not due any more
 */
export const withCalculationMax = (cycle: PercentProgression, max: number, date: ISODate): PercentProgression =>
    ({ ...placed(cycle, date, cycleWeekOf(cycle, date).week, false), max });

// Beyond this many reps the formula says little.
const MOST_REPS_TO_ESTIMATE = 10;
const EPLEY_DIVISOR = 30;

/**
 * The weight one could lift once, estimated from a set by Epley's formula: kg × (1 + reps / 30).
 * @param kg - The weight of the set
 * @param reps - Its reps
 * @returns The estimate in kg, or null for a set that cannot tell
 */
export const estimatedMax = (kg: number | null, reps: number): number | null => {
    if (kg === null || kg <= 0 || reps < 1 || reps > MOST_REPS_TO_ESTIMATE) return null;
    // One rep is the max itself.
    return reps === 1 ? kg : kg * (1 + reps / EPLEY_DIVISOR);
};

/**
 * The calculation max the best set of an exercise gives.
 * @param history - The workouts
 * @param exerciseId - The exercise
 * @param rounding - The step to round it to, in kg
 * @param range - Only workouts from `from` on and before `until`; left out, all
 * @returns The max in kg, or null without a set to tell from
 */
export const estimateMaxFrom = (history: readonly Workout[], exerciseId: string, rounding: number, range?: { from: ISODate; until: ISODate }): number | null => {
    const estimates = history
        .filter(({ date }) => !range || (date >= range.from && date < range.until))
        .flatMap(({ exercises }) => exercises.filter(exercise => exercise.exerciseId === exerciseId && exercise.measure === undefined))
        .flatMap(({ sets }) => sets.map(set => (set.at === null ? null : estimatedMax(set.kg, set.reps))))
        .filter(estimate => estimate !== null);
    return estimates.length > 0 ? roundWeight(Math.max(...estimates), rounding) : null;
};

/**
 * The calculation max to suggest for a new cycle, from the sets of the one before it.
 * @param cycle - The cycle
 * @param exerciseId - The exercise
 * @param history - The workouts
 * @param date - Today
 * @returns The max in kg, or null when nothing was logged to estimate it from
 */
export const suggestedMax = (cycle: PercentProgression, exerciseId: string, history: readonly Workout[], date: ISODate): number | null => {
    const { cycleStart } = cycleWeekOf(cycle, date);
    const lastCycle = plusWeeks(cycleStart, -(cycle.weeks + 1));
    // A repeated week made the cycle longer; when several went by, only the latest counts.
    const isFirst = daysBetween(fromLocalISODate(cycle.from), fromLocalISODate(lastCycle)) <= DAYS_PER_WEEK;
    return estimateMaxFrom(history, exerciseId, cycle.rounding, { from: isFirst ? cycle.from : lastCycle, until: cycleStart });
};

/**
 * Changes the cycle of every exercise that is in the same week of an equally long cycle, so that exercises started together stay together.
 * @param cycle - The cycle that is changed
 * @param date - Today
 * @param change - What happens to it and those with it
 * @returns What to apply to each planned exercise of the plan; one without such a cycle comes back as it is
 */
export const inStepWith = (cycle: PercentProgression, date: ISODate, change: (cycle: PercentProgression) => PercentProgression) => {
    const own = cycleWeekOf(cycle, date);
    return (entry: PlannedExercise): PlannedExercise => {
        const other = progressionOf(entry);
        if (other?.kind !== 'percent' || other.weeks !== cycle.weeks) return entry;
        const { cycleStart, isRepeated } = cycleWeekOf(other, date);
        return cycleStart === own.cycleStart && isRepeated === own.isRepeated ? { ...entry, progression: change(other) } : entry;
    };
};

/**
 * Gives an exercise another calculation max wherever the plan has it with the same one.
 * @param planned - The planned exercise
 * @param max - The calculation max in kg
 * @param date - Today
 * @returns What to apply to each planned exercise of the plan
 */
export const maxForAll = (planned: PlannedExercise, max: number, date: ISODate) => {
    const cycle = progressionOf(planned);
    return (entry: PlannedExercise): PlannedExercise => {
        const other = progressionOf(entry);
        if (cycle?.kind !== 'percent' || other?.kind !== 'percent' || entry.exerciseId !== planned.exerciseId || other.max !== cycle.max) return entry;
        return { ...entry, progression: withCalculationMax(other, max, date) };
    };
};
