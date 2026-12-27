import { MAX_SET_KG, PLANNED_EXERCISE_LIMITS, SET_MINUTES_STEP, SET_WEIGHT_STEP_KG } from '@core/constants';
import { HOLD_LIMITS, TIME_LIMITS, toMinutes, toSeconds } from '@core/training';
import type { LoggedSet, Measure, SetChange } from '@core/training';

/** A value of a set to fill in. */
export interface SetColumn {
    key: 'kg' | 'reps' | 'minutes' | 'seconds' | 'km' | 'bpm';
    /** What stands in the field; null leaves it empty. */
    read: (set: LoggedSet) => number | null;
    write: (value: number | null) => SetChange;
    /** How much − and + change it; left out, it is only typed. */
    step?: number;
    max: number;
    whole?: boolean;
}

const COLUMNS: Record<SetColumn['key'], SetColumn> = {
    kg: { key: 'kg', read: set => set.kg, write: kg => ({ kg }), step: SET_WEIGHT_STEP_KG, max: MAX_SET_KG },
    reps: { key: 'reps', read: set => set.reps || null, write: reps => ({ reps: reps ?? 0 }), step: 1, max: PLANNED_EXERCISE_LIMITS.reps, whole: true },
    minutes: { key: 'minutes', read: set => (set.seconds ? toMinutes(set.seconds) : null), write: minutes => ({ seconds: toSeconds(minutes ?? 0) }), step: SET_MINUTES_STEP, max: toMinutes(TIME_LIMITS.maxSeconds) },
    seconds: { key: 'seconds', read: set => set.seconds || null, write: seconds => ({ seconds: seconds ?? 0 }), step: HOLD_LIMITS.step, max: HOLD_LIMITS.max, whole: true },
    km: { key: 'km', read: set => set.km ?? null, write: km => ({ km: km ?? undefined }), max: TIME_LIMITS.km },
    bpm: { key: 'bpm', read: set => set.bpm ?? null, write: bpm => ({ bpm: bpm ?? undefined }), max: TIME_LIMITS.bpm, whole: true },
};

/** The rows of fields of an exercise, by how it is measured. */
export const FIELD_ROWS: Readonly<Record<Measure, readonly (readonly SetColumn[])[]>> = {
    sets: [[COLUMNS.kg, COLUMNS.reps]],
    minutes: [[{ ...COLUMNS.minutes, step: 1 }], [COLUMNS.km, COLUMNS.bpm]],
    rounds: [[COLUMNS.minutes]],
    holds: [[COLUMNS.seconds]],
};

/**
 * A value one step lower or higher. Below the first step it is empty: no weight, or nothing done.
 * @param column - The value's column
 * @param value - The value now, null when empty
 * @param by - One step down or up
 * @returns The new value, or the same at its end
 */
export const stepped = ({ step = 1, max }: Pick<SetColumn, 'step' | 'max'>, value: number | null, by: 1 | -1): number | null => {
    const next = Math.round(((value ?? 0) + by * step) * 100) / 100;
    if (next > max) return value;
    return next > 0 ? next : null;
};
