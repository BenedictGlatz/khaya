import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StoredExercise, TrainingSplit, Workout } from '@core/training/types';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:training');

// ==================== TRAINING ====================

// Each item is one record of its entry, by its id (`MAP_KEYS` in @core/sync/records), as native keeps one row per item.
type TrainingKey = typeof STORAGE_KEYS.TRAINING_SPLITS | typeof STORAGE_KEYS.EXERCISES | typeof STORAGE_KEYS.WORKOUTS;

const loadMap = async <Item>(key: TrainingKey): Promise<Record<string, Item>> => {
    const json = await AsyncStorage.getItem(key);
    return json ? (JSON.parse(json) as Record<string, Item>) : {};
};

const save = async (key: TrainingKey, item: { id: string }): Promise<boolean> => {
    try {
        await AsyncStorage.setItem(key, JSON.stringify({ ...(await loadMap(key)), [item.id]: item }));
        return true;
    } catch (error) {
        logger.error(`Error saving to ${key}:`, error);
        return false;
    }
};

const loadAll = async <Item>(key: TrainingKey): Promise<Item[]> => {
    try {
        return Object.values(await loadMap<Item>(key));
    } catch (error) {
        logger.error(`Error loading ${key}:`, error);
        return [];
    }
};

const remove = async (key: TrainingKey, id: string): Promise<boolean> => {
    try {
        const items = await loadMap<unknown>(key);
        delete items[id];
        await AsyncStorage.setItem(key, JSON.stringify(items));
        return true;
    } catch (error) {
        logger.error(`Error deleting from ${key}:`, error);
        return false;
    }
};

/**
 * Adds a split, or replaces the one with its id.
 * @param split - The split
 * @returns True if saved
 */
export const saveTrainingSplitToDB = (split: TrainingSplit): Promise<boolean> => save(STORAGE_KEYS.TRAINING_SPLITS, split);

/**
 * Loads every split.
 * @returns The splits, the oldest first
 */
export const loadTrainingSplitsFromDB = async (): Promise<TrainingSplit[]> =>
    (await loadAll<TrainingSplit>(STORAGE_KEYS.TRAINING_SPLITS)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

/**
 * Deletes a split with its days.
 * @param id - The split's id
 * @returns True if deleted
 */
export const deleteTrainingSplitFromDB = (id: string): Promise<boolean> => remove(STORAGE_KEYS.TRAINING_SPLITS, id);

/**
 * Adds an exercise, or replaces the one with its id.
 * @param exercise - The exercise
 * @returns True if saved
 */
export const saveExerciseToDB = (exercise: StoredExercise): Promise<boolean> => save(STORAGE_KEYS.EXERCISES, exercise);

/**
 * Loads the exercises the user added or changed.
 * @returns The exercises
 */
export const loadStoredExercisesFromDB = (): Promise<StoredExercise[]> => loadAll<StoredExercise>(STORAGE_KEYS.EXERCISES);

/**
 * Deletes an exercise the user added, or their changes to one of the library.
 * @param id - The exercise's id
 * @returns True if deleted
 */
export const deleteExerciseFromDB = (id: string): Promise<boolean> => remove(STORAGE_KEYS.EXERCISES, id);

/**
 * Adds a workout, or replaces the one with its id.
 * @param workout - The workout
 * @returns True if saved
 */
export const saveWorkoutToDB = (workout: Workout): Promise<boolean> => save(STORAGE_KEYS.WORKOUTS, workout);

/**
 * Loads every workout.
 * @returns The workouts, the oldest first
 */
export const loadWorkoutsFromDB = async (): Promise<Workout[]> =>
    (await loadAll<Workout>(STORAGE_KEYS.WORKOUTS)).sort((a, b) => a.startedAt.localeCompare(b.startedAt));

/**
 * Deletes a workout.
 * @param id - The workout's id
 * @returns True if deleted
 */
export const deleteWorkoutFromDB = (id: string): Promise<boolean> => remove(STORAGE_KEYS.WORKOUTS, id);
