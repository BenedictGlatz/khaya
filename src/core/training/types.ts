// The training side of the domain model (ADR 0049). Free of React and storage, like the calculations.

/** The muscles an exercise can train, from the front of the body to the legs. */
export const MUSCLES = [
    'chest', 'abs', 'biceps', 'brachialis', 'forearms', 'frontDelts', 'sideDelts', 'rearDelts', 'triceps',
    'traps', 'lats', 'teres', 'lowerBack', 'quads', 'glutes', 'adductors', 'hamstrings', 'calves',
] as const;

/** One muscle. */
export type Muscle = typeof MUSCLES[number];

/** How much of a set each muscle gets, 0 to 1; a muscle left out gets nothing. */
export type MuscleShares = Partial<Record<Muscle, number>>;

/** An exercise as stored: one of the user's own, or their version of one from the library. */
export interface StoredExercise {
    /** The library's id for a changed library exercise, else one of its own. */
    id: string;
    /** Left out while a library exercise keeps its translated name. */
    name?: string;
    muscles: MuscleShares;
}

/** One exercise in a training day. */
export interface PlannedExercise {
    /** Its own id: the same exercise can be planned twice in a day, heavy and light. */
    id: string;
    exerciseId: string;
    /** 0 for one without sets, such as a warm-up or cardio. */
    sets: number;
    reps: number;
    /** Drop sets of the whole exercise, on top of the sets. */
    drops: number;
}

/** One day of a split. */
export interface TrainingDay {
    id: string;
    name: string;
    exercises: PlannedExercise[];
}

/** A training plan: its days are each trained once a week. */
export interface TrainingSplit {
    id: string;
    name: string;
    createdAt: string;
    days: TrainingDay[];
}
