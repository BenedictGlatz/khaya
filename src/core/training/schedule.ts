// When the days of a plan come round: on weekdays, or one after the other in a rhythm (ADR 0059, ADR 0061).
import type { ISODate } from '@core/storage/types';
import { addDays, daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { TrainingDay, TrainingSplit } from './types';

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

/** A day of a rhythm: a training, or a rest day after it. */
export interface RhythmStep {
    day: TrainingDay;
    /** 0 on the day of the training itself, 1 on the first rest day after it. */
    rest: number;
}

/**
 * One round of a rhythm, day by day.
 * @param split - The split
 * @returns Each training followed by its rest days
 */
export const rhythmSteps = (split: Pick<TrainingSplit, 'days'>): RhythmStep[] =>
    split.days.flatMap(day => Array.from({ length: 1 + (day.restAfter ?? 0) }, (_, rest) => ({ day, rest })));

// Where a rhythm nobody placed is counted from. The date is cut from the timestamp rather than read as local
// time, so that every device and the server name the same day.
const startOf = (split: TrainingSplit): ISODate => split.rhythmFrom?.date ?? split.createdAt.slice(0, 'YYYY-MM-DD'.length);

/**
 * What a rhythm has for a date. It goes by the calendar alone, whether or not trainings are logged (ADR 0061).
 * @param split - The split
 * @param date - Any date
 * @returns The step, or null for a split without days
 */
export const rhythmStepOn = (split: TrainingSplit, date: ISODate): RhythmStep | null => {
    const steps = rhythmSteps(split);
    if (steps.length === 0) return null;
    const first = Math.max(0, steps.findIndex(step => step.day.id === split.rhythmFrom?.dayId));
    const passed = first + daysBetween(fromLocalISODate(startOf(split)), fromLocalISODate(date));
    // Dates before the start count backwards.
    return steps[((passed % steps.length) + steps.length) % steps.length] ?? null;
};

/**
 * The split with its rhythm moved, so that a step falls on a date; the others follow.
 * @param split - The split
 * @param date - The date, such as today
 * @param step - What is on it
 * @returns A new split
 */
export const withRhythmStepOn = (split: TrainingSplit, date: ISODate, step: RhythmStep): TrainingSplit =>
    ({ ...split, rhythmFrom: { date: toLocalISODate(addDays(fromLocalISODate(date), -step.rest)), dayId: step.day.id } });

/**
 * Keeps today where it is when a split was changed: another order or more rest days change what comes
 * after today only. A rhythm just switched on starts today, unless it was placed before.
 * @param before - The split before the change, or null for a new one
 * @param after - The split after it
 * @param today - Today
 * @returns The changed split, with its rhythm placed
 */
export const keepRhythmToday = (before: TrainingSplit | null, after: TrainingSplit, today: ISODate): TrainingSplit => {
    const [first] = after.days;
    if (!after.rhythm || !first) return after;
    const step = before?.rhythm ? rhythmStepOn(before, today) : null;
    if (before && step) {
        // A deleted day gives its place to the one that moved up.
        const day = after.days.find(({ id }) => id === step.day.id) ?? after.days[before.days.indexOf(step.day)] ?? first;
        const rest = day.id === step.day.id ? Math.min(step.rest, day.restAfter ?? 0) : 0;
        return withRhythmStepOn(after, today, { day, rest });
    }
    const isPlaced = after.days.some(day => day.id === after.rhythmFrom?.dayId);
    return isPlaced ? after : withRhythmStepOn(after, today, { day: first, rest: 0 });
};

/**
 * The next training of a rhythm.
 * @param split - The split
 * @param today - Today
 * @returns The day and its date, today on a training day; null for a split without days
 */
export const nextInRhythm = (split: TrainingSplit, today: ISODate): { day: TrainingDay; date: ISODate } | null => {
    for (let ahead = 0; ahead < cycleLength(split); ahead++) {
        const date = toLocalISODate(addDays(fromLocalISODate(today), ahead));
        const step = rhythmStepOn(split, date);
        if (step?.rest === 0) return { day: step.day, date };
    }
    return null;
};
