// The training side of the domain model (ADR 0049). Free of React and storage, like the calculations.
import type { ISODate } from '@core/storage/types';

/** The muscles an exercise can train, from the front of the body to the legs. */
export const MUSCLES = [
    'chest', 'abs', 'biceps', 'brachialis', 'forearms', 'frontDelts', 'sideDelts', 'rearDelts', 'triceps',
    'traps', 'lats', 'teres', 'lowerBack', 'quads', 'glutes', 'adductors', 'hamstrings', 'calves',
] as const;

/** One muscle. */
export type Muscle = typeof MUSCLES[number];

/** How much of a set each muscle gets, 0 to 1; a muscle left out gets nothing. */
export type MuscleShares = Partial<Record<Muscle, number>>;

/** How an exercise is measured: sets of reps, one session of some minutes, or rounds of some minutes (ADR 0063). */
export const MEASURES = ['sets', 'minutes', 'rounds'] as const;

/** One way to measure an exercise. */
export type Measure = typeof MEASURES[number];

/** An exercise as stored: one of the user's own, or their version of one from the library. */
export interface StoredExercise {
    /** The library's id for a changed library exercise, else one of its own. */
    id: string;
    /** Left out while a library exercise keeps its translated name. */
    name?: string;
    muscles: MuscleShares;
    /** One of the app's sports or one the user named; left out, that of the library or strength training. */
    sport?: string;
    /** Left out, that of the library or the sport's usual one. */
    measure?: Measure;
}

/** One exercise in a training day. */
export interface PlannedExercise {
    /** Its own id: the same exercise can be planned twice in a day, heavy and light. */
    id: string;
    exerciseId: string;
    /** 0 for one without sets, such as a warm-up; the rounds of one in rounds, 1 for one in minutes. */
    sets: number;
    reps: number;
    /** Drop sets of the whole exercise, on top of the sets. */
    drops: number;
    /** How long the session or each round takes, for an exercise by time. */
    seconds?: number;
    /** The rest after each set; left out, the suggested one (`rest.ts`). */
    restSeconds?: number;
}

/** One day of a split. */
export interface TrainingDay {
    id: string;
    name: string;
    exercises: PlannedExercise[];
    /** The weekdays it is trained on, as `Date.getDay()` numbers; each belongs to one day of the split (ADR 0057). */
    weekdays?: number[];
    /** The rest days that follow it in a rhythm; left out, none (ADR 0059). */
    restAfter?: number;
}

/** A training plan. */
export interface TrainingSplit {
    id: string;
    name: string;
    createdAt: string;
    days: TrainingDay[];
    /** Its days follow one another with their rest days, whatever the weekday, instead of on weekdays (ADR 0059). */
    rhythm?: boolean;
    /** Where the rhythm is counted from: a day trained on a date (ADR 0061); left out, the first day when the plan was made. */
    rhythmFrom?: { date: ISODate; dayId: string };
}

/** One set of a workout. */
export interface LoggedSet {
    /** The weight, on top of the body's own; null with bodyweight only. */
    kg: number | null;
    reps: number;
    /** When it was confirmed, in seconds after the workout started; null while it is still to do. */
    at: number | null;
    drop?: true;
    /** How long it took, for an exercise by time; such a one has no weight and no reps. */
    seconds?: number;
    /** The distance and the average heart rate of a session, when the user noted them. */
    km?: number;
    bpm?: number;
}

/** One exercise of a workout. */
export interface LoggedExercise {
    /** The planned exercise's id. */
    id: string;
    exerciseId: string;
    /** Its name at the time, for when the exercise is deleted later. */
    name: string;
    /** The rest meant to follow each set, in seconds. */
    rest: number;
    /** Left out for sets of reps. */
    measure?: Exclude<Measure, 'sets'>;
    sets: LoggedSet[];
}

/** A training day as it was done (ADR 0054). It stands on its own: later changes to the plan leave it as it is. */
export interface Workout {
    id: string;
    /** The day it started, 'YYYY-MM-DD'. */
    date: string;
    startedAt: string;
    /** Null while it is under way. */
    endedAt: string | null;
    /** Logged as planned with one tap (#500): how long it took is not known. */
    quick?: true;
    dayId: string;
    dayName: string;
    exercises: LoggedExercise[];
}
