import type { StoredExercise, TrainingSplit, Workout } from '@core/training/types';

/** The training part of what a platform backend must provide (ADR 0049); part of `StorageBackend`. */
export interface TrainingStorage {
    /** Adds the split, or replaces the one with its id. */
    saveTrainingSplitToDB: (split: TrainingSplit) => Promise<boolean>;
    /** Every split, the oldest first. */
    loadTrainingSplitsFromDB: () => Promise<TrainingSplit[]>;
    deleteTrainingSplitFromDB: (id: string) => Promise<boolean>;
    /** Adds the exercise, or replaces the one with its id. */
    saveExerciseToDB: (exercise: StoredExercise) => Promise<boolean>;
    /** Only what the user added or changed; the library is in the code. */
    loadStoredExercisesFromDB: () => Promise<StoredExercise[]>;
    deleteExerciseFromDB: (id: string) => Promise<boolean>;
    /** Adds the workout, or replaces the one with its id. */
    saveWorkoutToDB: (workout: Workout) => Promise<boolean>;
    /** Every workout, the oldest first. */
    loadWorkoutsFromDB: () => Promise<Workout[]>;
    deleteWorkoutFromDB: (id: string) => Promise<boolean>;
}
