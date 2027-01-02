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

/** How an exercise is measured: sets of reps, one session of some minutes, rounds of some minutes, or sets held for some seconds (ADR 0063). */
export const MEASURES = ['sets', 'minutes', 'rounds', 'holds'] as const;

/** One way to measure an exercise. */
export type Measure = typeof MEASURES[number];

/** The part of the body a stretch is listed under. Stretches train no muscle, so their shares cannot tell. */
export const STRETCH_AREAS = ['hips', 'legs', 'back', 'chestShoulders', 'arms'] as const;

/** One of them. */
export type StretchArea = typeof STRETCH_AREAS[number];

/** Whether the sets of an exercise are counted in reps or held for a time. */
export type SetUnit = 'reps' | 'time';

/** What an exercise trains above all (ADR 0073). */
export const TRAINING_KINDS = ['strength', 'endurance', 'both', 'mobility'] as const;

/** One of them. */
export type TrainingKind = typeof TRAINING_KINDS[number];

/** How strenuous something by time is, told by how well one can still talk (CDC's talk test). */
export const EFFORTS = ['easy', 'medium', 'hard'] as const;

/** One of them. */
export type Effort = typeof EFFORTS[number];

/** How much an exercise by time demands a muscle; a muscle left out hardly at all. Rough on purpose: there is no finer figure to go by. */
export type Demand = 'some' | 'strong';

/** The muscles an exercise by time demands. Unlike {@link MuscleShares} they build nothing up and never count as sets. */
export type MuscleDemands = Partial<Record<Muscle, Demand>>;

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
    /** Whether it is usually done once per side. */
    eachSide?: boolean;
    /** Where a stretch is listed. */
    area?: StretchArea;
    /** Left out, that of the library or the usual one, see `endurance.ts`. */
    trains?: TrainingKind;
    /** How strenuous it mostly is, for one by time; left out, as above. */
    effort?: Effort;
    /** The muscles one by time demands; left out, those of the library. */
    demands?: MuscleDemands;
}

/** More reps within a range first, then more weight (ADR 0077). */
export interface RepsProgression {
    kind: 'reps';
    /** The range of reps. */
    min: number;
    max: number;
    /** What the weight goes up by once every set reached `max`, in kg. */
    step: number;
    /** The day a lighter week began that the user took. */
    lighterFrom?: ISODate;
    /** The day the user dismissed the hint that nothing improves any more. */
    hintClosed?: ISODate;
}

/** A share of the calculation max that rises every week, followed by a deload week (ADR 0077). */
export interface PercentProgression {
    kind: 'percent';
    /** The calculation max in kg; 0 until the user gave one. */
    max: number;
    /** The percentage of it in the first week and in the deload week. */
    start: number;
    /** What is added every week, in percentage points. */
    increase: number;
    /** The weeks before the deload week. */
    weeks: number;
    /** Weights are multiples of this, in kg. */
    rounding: number;
    /** The first day of the calendar week the cycle began in. Once it is over the next one follows, and is not confirmed until this moves on to it. */
    from: ISODate;
    /** The first day of a week that is done once more: the week after it has the same number. */
    repeated?: ISODate;
}

/** How a planned exercise gets harder. */
export type Progression = RepsProgression | PercentProgression;

/** Why a workout proposed the weight and reps it did; kept with it, so that a lighter week is not taken for a step back. */
export type ProposalReason =
    /** Never trained: a weight for that many reps is to be found. */
    | { kind: 'first'; min: number; max: number }
    /** Every set reached that many reps: more weight. */
    | { kind: 'raise'; reps: number; step: number }
    /** Every set reached that many reps with bodyweight only, which cannot go up by itself. */
    | { kind: 'reached'; reps: number }
    /** The same weight, one rep more. */
    | { kind: 'reps'; max: number }
    /** A lighter week the user took. */
    | { kind: 'lighter' }
    | { kind: 'cycle'; week: number; weeks: number; percent: number; max: number }
    | { kind: 'deload'; percent: number; max: number };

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
    /** How long the session, each round or each hold takes, for an exercise by time. */
    seconds?: number;
    /** Reps or time, chosen for this entry; left out, as the exercise is measured. Only for `sets` and `holds`. */
    by?: SetUnit;
    /** Whether each set is done once per side, chosen for this entry; left out, as the exercise says. */
    eachSide?: boolean;
    /** The rest after each set; left out, the suggested one (`rest.ts`). */
    restSeconds?: number;
    /** In a pair (ADR 0090): a partner does a round as long after each of one's own, with the rest as the change. Only for rounds. */
    withPartner?: true;
    /** How it gets harder; left out, not at all. Only for sets of reps. Read it with `progressionOf`, which checks it. */
    progression?: Progression;
}

/** How many trainings one calendar day can hold. */
export const MAX_UNITS_PER_DAY = 4;

/** One training of a split. Several can fall on one calendar day. */
export interface TrainingDay {
    id: string;
    name: string;
    exercises: PlannedExercise[];
    /** The weekdays it is trained on, as `Date.getDay()` numbers. Up to {@link MAX_UNITS_PER_DAY} days of a split can share one. */
    weekdays?: number[];
    /** The rest days that follow it in a rhythm; left out, none (ADR 0059). */
    restAfter?: number;
    /** In a rhythm: trained on the same calendar day as the one before it. The rest days are then those of the first of them. */
    sameDay?: true;
}

/** A training plan. */
export interface TrainingSplit {
    id: string;
    name: string;
    createdAt: string;
    days: TrainingDay[];
    /** Its days follow one another with their rest days, whatever the weekday, instead of on weekdays (ADR 0059). */
    rhythm?: boolean;
    /**
     * Where the rhythm is counted from: a day trained on a date (ADR 0061); left out, the first day when the plan was made.
     * With `isStart` it only begins then, and the days before have nothing (ADR 0071).
     */
    rhythmFrom?: { date: ISODate; dayId: string; isStart?: true };
    /** The order of the trainings on a weekday that has several: their ids by `Date.getDay()` number; left out, as in `days`. */
    unitOrder?: Partial<Record<number, string[]>>;
}

/** One set of a workout. */
export interface LoggedSet {
    /** The weight, on top of the body's own; null with bodyweight only. */
    kg: number | null;
    reps: number;
    /** When it was confirmed, in seconds after the workout started; null while it is still to do. */
    at: number | null;
    drop?: true;
    /** The side it was done on, for an exercise done once per side. */
    side?: 'left' | 'right';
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
    /** In a pair, as planned. */
    withPartner?: true;
    /** How strenuous minutes or rounds were, once the user said so; left out, as usual. */
    effort?: Effort;
    /** What its weight and reps were proposed by, for an exercise with a progression. */
    reason?: ProposalReason;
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
