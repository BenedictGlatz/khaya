import type { StoredExercise, TrainingSplit, Workout } from '@core/training/types';
import { createLogger } from '@core/logger';
import { getDatabase } from './connection';

const logger = createLogger('DB:training');

// ==================== TRAINING ====================

// A split or workout is only ever read and written whole, so each is one JSON text (ADR 0049).
type TrainingTable = 'training_splits' | 'exercises' | 'workouts';

const save = async (table: TrainingTable, item: { id: string }): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.runAsync(`INSERT OR REPLACE INTO ${table} (id, data) VALUES (?, ?)`, [item.id, JSON.stringify(item)]);
        return true;
    } catch (error) {
        logger.error(`Error saving to ${table}:`, error);
        return false;
    }
};

const loadAll = async <Item>(table: TrainingTable): Promise<Item[]> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<{ data: string }>(`SELECT data FROM ${table}`);
        return rows.map(row => JSON.parse(row.data) as Item);
    } catch (error) {
        logger.error(`Error loading ${table}:`, error);
        return [];
    }
};

const remove = async (table: TrainingTable, id: string): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.runAsync(`DELETE FROM ${table} WHERE id = ?`, [id]);
        return true;
    } catch (error) {
        logger.error(`Error deleting from ${table}:`, error);
        return false;
    }
};

/**
 * Adds a split, or replaces the one with its id.
 * @param split - The split
 * @returns True if saved
 */
export const saveTrainingSplitToDB = (split: TrainingSplit): Promise<boolean> => save('training_splits', split);

/**
 * Loads every split.
 * @returns The splits, the oldest first
 */
export const loadTrainingSplitsFromDB = async (): Promise<TrainingSplit[]> =>
    (await loadAll<TrainingSplit>('training_splits')).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

/**
 * Deletes a split with its days.
 * @param id - The split's id
 * @returns True if deleted
 */
export const deleteTrainingSplitFromDB = (id: string): Promise<boolean> => remove('training_splits', id);

/**
 * Adds an exercise, or replaces the one with its id.
 * @param exercise - The exercise
 * @returns True if saved
 */
export const saveExerciseToDB = (exercise: StoredExercise): Promise<boolean> => save('exercises', exercise);

/**
 * Loads the exercises the user added or changed.
 * @returns The exercises
 */
export const loadStoredExercisesFromDB = (): Promise<StoredExercise[]> => loadAll<StoredExercise>('exercises');

/**
 * Deletes an exercise the user added, or their changes to one of the library.
 * @param id - The exercise's id
 * @returns True if deleted
 */
export const deleteExerciseFromDB = (id: string): Promise<boolean> => remove('exercises', id);

/**
 * Adds a workout, or replaces the one with its id.
 * @param workout - The workout
 * @returns True if saved
 */
export const saveWorkoutToDB = (workout: Workout): Promise<boolean> => save('workouts', workout);

/**
 * Loads every workout.
 * @returns The workouts, the oldest first
 */
export const loadWorkoutsFromDB = async (): Promise<Workout[]> =>
    (await loadAll<Workout>('workouts')).sort((a, b) => a.startedAt.localeCompare(b.startedAt));

/**
 * Deletes a workout.
 * @param id - The workout's id
 * @returns True if deleted
 */
export const deleteWorkoutFromDB = (id: string): Promise<boolean> => remove('workouts', id);
