// How a planned exercise gets harder (#529, ADR 0077): what can be set, and reading it safely.
import { MAX_SET_KG, PLANNED_EXERCISE_LIMITS, SET_WEIGHT_STEP_KG } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import type { PercentProgression, PlannedExercise, Progression, RepsProgression } from './types';

/** What can be set for a progression, and how much − and + change it. */
export const PROGRESSION_LIMITS = {
    reps: { min: 1, max: PLANNED_EXERCISE_LIMITS.reps, step: 1 },
    /** The weight step and the step weights are rounded to, in kg. */
    kg: { min: 0.5, max: 20, step: 0.5 },
    max: { min: 0, max: MAX_SET_KG, step: SET_WEIGHT_STEP_KG },
    start: { min: 30, max: 100, step: 2.5 },
    increase: { min: 0.5, max: 10, step: 0.5 },
    weeks: { min: 2, max: 12, step: 1 },
} as const;

// A range this wide above the planned reps: 8 becomes 8 to 12.
const RANGE_WIDTH = 4;
const USUAL_START_PERCENT = 75;
const USUAL_INCREASE = 2.5;
const USUAL_WEEKS = 6;

/**
 * The progression by reps an exercise starts with.
 * @param reps - The reps planned so far, the lower end of the range
 * @returns The progression
 */
export const newRepsProgression = (reps: number): RepsProgression => {
    const min = Math.min(PROGRESSION_LIMITS.reps.max, Math.max(PROGRESSION_LIMITS.reps.min, reps));
    return { kind: 'reps', min, max: Math.min(PROGRESSION_LIMITS.reps.max, min + RANGE_WIDTH), step: SET_WEIGHT_STEP_KG };
};

/**
 * The percent cycle an exercise starts with, in its first week.
 * @param max - The calculation max in kg, 0 when it is not known
 * @param from - The first day of the calendar week it starts in
 * @returns The progression
 */
export const newPercentProgression = (max: number, from: ISODate): PercentProgression =>
    ({ kind: 'percent', max, start: USUAL_START_PERCENT, increase: USUAL_INCREASE, weeks: USUAL_WEEKS, rounding: SET_WEIGHT_STEP_KG, from });

const isWithin = (value: unknown, { min, max }: { min: number; max: number }): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

const isDate = (value: unknown): value is ISODate => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

// Whether stored data is a progression this version knows; a newer app may store others.
const isProgression = (value: unknown): value is Progression => {
    if (typeof value !== 'object' || value === null) return false;
    const { reps, kg, max, start, increase, weeks } = PROGRESSION_LIMITS;
    const given = value as Partial<Record<string, unknown>>;
    if (given.kind === 'reps') return isWithin(given.min, reps) && isWithin(given.max, reps) && given.min <= given.max && isWithin(given.step, kg);
    if (given.kind !== 'percent') return false;
    return isWithin(given.max, max) && isWithin(given.start, start) && isWithin(given.increase, increase)
        && isWithin(given.weeks, weeks) && Number.isInteger(given.weeks) && isWithin(given.rounding, kg) && isDate(given.from);
};

/**
 * The progression of a planned exercise.
 * @param entry - The planned exercise
 * @returns It, or null when it is off, cannot be read, or the exercise has no sets of reps
 */
export const progressionOf = (entry: Pick<PlannedExercise, 'progression' | 'sets' | 'seconds' | 'by'>): Progression | null => {
    if (entry.sets < 1 || entry.seconds !== undefined || entry.by === 'time') return null;
    return isProgression(entry.progression) ? entry.progression : null;
};

/**
 * A planned exercise with another progression. Its planned reps follow the range, for whatever goes by them.
 * @param entry - The planned exercise
 * @param progression - The progression, or null for none
 * @returns A new entry
 */
export const withProgression = (entry: PlannedExercise, progression: Progression | null): PlannedExercise => {
    const { progression: _before, ...others } = entry;
    if (!progression) return others;
    return { ...others, ...(progression.kind === 'reps' ? { reps: progression.min } : {}), progression };
};

/**
 * A weight rounded to what can be loaded.
 * @param kg - The weight
 * @param step - The step, in kg
 * @returns The nearest multiple of the step
 */
export const roundWeight = (kg: number, step: number): number => Math.round(Math.round(kg / step) * step * 100) / 100;
