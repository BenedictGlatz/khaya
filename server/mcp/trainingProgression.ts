// How a planned exercise gets harder, as Claude reads and sets it (#529, ADR 0077). Checked by the same limits as in the app.
import {
    PROGRESSION_LIMITS, cycleWeekOf, highestPercentOf, newPercentProgression, newRepsProgression, progressionOf, withCalculationMax, withCycleLength, withCycleWeek, withProgression,
} from '@core/training';
import type { PercentProgression, PlannedExercise, Progression, RepsProgression } from '@core/training';
import { fromLocalISODate, startOfWeek, toLocalISODate } from '@core/utils/dates';
import type { ISODate } from '@core/storage/types';
import { ToolInputError, numberArgument } from './toolInput';
import type { ToolArguments } from './toolInput';

/** What a cycle's weeks are counted by. */
export interface ProgressionCalendar {
    today: ISODate;
    /** The weekday weeks start on, 0 = Sunday. */
    weekStartDay: number;
}

const { reps, kg, max, start, increase, weeks } = PROGRESSION_LIMITS;
const numberOf = ({ min, max: most }: { min: number; max: number }, description: string) => ({ type: 'number', minimum: min, maximum: most, description });
const integerOf = ({ min, max: most }: { min: number; max: number }, description: string) => ({ type: 'integer', minimum: min, maximum: most, description });

/** The schema of an exercise's `progression`. */
export const PROGRESSION_SCHEMA = {
    type: 'object',
    description: 'How the exercise gets harder, only for sets of reps with weight. `reps`: more reps within a range, and more weight once every set reached its top. '
        + '`percent`: a share of a calculation max that rises every week, then one deload week with one set fewer, for powerlifting. `off`: none. '
        + 'Left out, it stays as it was; so does every value left out here.',
    properties: {
        kind: { type: 'string', enum: ['off', 'reps', 'percent'] },
        minReps: integerOf(reps, 'reps: the lower end of the range. It replaces the exercise\'s `reps`, which are used when this is left out for a new one.'),
        maxReps: integerOf(reps, 'reps: the upper end of the range; 4 above the lower one by default.'),
        weightStep: numberOf(kg, 'reps: the kg added; 2.5 by default.'),
        calculationMax: numberOf({ ...max, min: 1 }, 'percent: the calculation max in kg, needed at first. Giving one confirms it for the running cycle. Never change it without the user\'s word.'),
        startPercent: numberOf(start, 'percent: the first week\'s percentage; 75 by default.'),
        weeklyIncrease: numberOf(increase, 'percent: percentage points added every week; 2.5 by default.'),
        weeks: integerOf(weeks, 'percent: the weeks before the deload week; 6 by default.'),
        rounding: numberOf(kg, 'percent: weights are multiples of this, in kg; 2.5 by default.'),
        week: integerOf({ min: 1, max: weeks.max + 1 }, 'percent: which week of the cycle this calendar week is; 1 starts the cycle again. Left out, it goes on as it is.'),
    },
    required: ['kind'],
    additionalProperties: false,
};

const isGiven = (args: ToolArguments, name: string): boolean => args[name] !== undefined && args[name] !== null;

// A number within its limits, or what it was.
const value = (args: ToolArguments, name: string, limits: { min: number; max: number }, before: number, isWhole = false): number => {
    if (!isGiven(args, name)) return before;
    const given = numberArgument(args, name, { min: limits.min, max: limits.max });
    if (isWhole && !Number.isInteger(given)) throw new ToolInputError(`"${name}" must be a whole number.`);
    return given;
};

const repsArgument = (args: ToolArguments, before: RepsProgression | null, plannedReps: number): RepsProgression => {
    const min = value(args, 'minReps', reps, before?.min ?? newRepsProgression(plannedReps).min, true);
    const usual = before ?? newRepsProgression(min);
    const changed = { ...usual, min, max: value(args, 'maxReps', reps, usual.max, true), step: value(args, 'weightStep', kg, usual.step) };
    if (changed.min > changed.max) throw new ToolInputError('"minReps" must not be above "maxReps".');
    return changed;
};

const percentArgument = (args: ToolArguments, before: PercentProgression | null, { today, weekStartDay }: ProgressionCalendar): PercentProgression => {
    if (!isGiven(args, 'calculationMax') && !before?.max) throw new ToolInputError('A percent cycle needs a "calculationMax" in kg.');
    let cycle = before ?? newPercentProgression(0, toLocalISODate(startOfWeek(fromLocalISODate(today), weekStartDay)));
    cycle = {
        ...cycle,
        start: value(args, 'startPercent', start, cycle.start),
        increase: value(args, 'weeklyIncrease', increase, cycle.increase),
        rounding: value(args, 'rounding', kg, cycle.rounding),
    };
    const length = value(args, 'weeks', weeks, cycle.weeks, true);
    if (length !== cycle.weeks) cycle = withCycleLength(cycle, length, today);
    if (isGiven(args, 'week')) cycle = withCycleWeek(cycle, value(args, 'week', { min: 1, max: cycle.weeks + 1 }, 1, true), today);
    return isGiven(args, 'calculationMax') ? withCalculationMax(cycle, numberArgument(args, 'calculationMax', { min: 1, max: max.max }), today) : cycle;
};

/**
 * A planned exercise with the progression Claude gave, or the one it had.
 * @param entry - The planned exercise, without a progression
 * @param item - The exercise's arguments
 * @param before - What was stored for it
 * @param isPossible - Whether it is done in sets of reps with weight
 * @param calendar - What the weeks are counted by
 * @returns The planned exercise to store
 */
export const withProgressionArgument = (
    entry: PlannedExercise, item: ToolArguments, before: Progression | undefined, isPossible: boolean, calendar: ProgressionCalendar,
): PlannedExercise => {
    if (!isGiven(item, 'progression')) {
        if (!before) return entry;
        const kept = { ...entry, progression: before };
        const readable = progressionOf(kept);
        return readable ? withProgression(entry, readable) : kept;
    }
    const args = item.progression;
    if (typeof args !== 'object' || args === null || Array.isArray(args)) throw new ToolInputError('"progression" must be an object.');
    const given = args as ToolArguments;
    if (given.kind === 'off') return entry;
    if (given.kind !== 'reps' && given.kind !== 'percent') throw new ToolInputError('"kind" of a progression must be off, reps or percent.');
    if (!isPossible || entry.sets < 1) throw new ToolInputError('A progression is only for exercises in sets of reps with weight.');
    const old = progressionOf({ ...entry, progression: before });
    return withProgression(entry, given.kind === 'reps'
        ? repsArgument(given, old?.kind === 'reps' ? old : null, entry.reps)
        : percentArgument(given, old?.kind === 'percent' ? old : null, calendar));
};

/**
 * The progression of a planned exercise as Claude reads it, a percent cycle with where it is today.
 * @param entry - The planned exercise
 * @param today - Today
 * @returns Its `progression`, or nothing when it has none
 */
export const describeProgression = (entry: PlannedExercise, today: ISODate): { progression?: Record<string, unknown> } => {
    const progression = progressionOf(entry);
    if (!progression) return {};
    if (progression.kind === 'reps') return { progression: { kind: 'reps', minReps: progression.min, maxReps: progression.max, weightStep: progression.step } };
    const { week, isDeload, percent, kg: weight, isMaxDue } = cycleWeekOf(progression, today);
    return {
        progression: {
            kind: 'percent', calculationMax: progression.max, startPercent: progression.start, weeklyIncrease: progression.increase, weeks: progression.weeks, rounding: progression.rounding,
            week, thisWeek: { percent, kg: weight, ...(isDeload ? { deload: true } : {}) },
            ...(isMaxDue ? { newCalculationMaxToConfirm: true } : {}),
            ...(highestPercentOf(progression) > 100 ? { warning: 'The last weeks go beyond 100 % of the calculation max.' } : {}),
        },
    };
};
