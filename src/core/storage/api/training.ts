import type { StoredExercise, TrainingSplit } from '@core/training/types';
import {
    deleteExerciseFromDB, deleteTrainingSplitFromDB, loadAppSettingFromDB, loadStoredExercisesFromDB, loadTrainingSplitsFromDB,
    saveAppSettingToDB, saveExerciseToDB, saveTrainingSplitToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== TRAINING ====================

// Synced as '@fit_fuel_setting_active_split' on the web, so every device shows the same split.
const ACTIVE_SPLIT_SETTING_KEY = 'active_split';

/**
 * Add a split, or replace the one with its id.
 * @param split - The split
 * @returns Success status
 */
export const saveTrainingSplit = async (split: TrainingSplit): Promise<boolean> => {
    await ensureDbInitialized();
    return saveTrainingSplitToDB(split);
};

/**
 * Load every split.
 * @returns The splits, the oldest first
 */
export const loadTrainingSplits = async (): Promise<TrainingSplit[]> => {
    await ensureDbInitialized();
    return loadTrainingSplitsFromDB();
};

/**
 * Delete a split with its days.
 * @param id - The split's id
 * @returns Success status
 */
export const deleteTrainingSplit = async (id: string): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteTrainingSplitFromDB(id);
};

/**
 * Load which split is trained at the moment.
 * @returns Its id, or null when none was chosen; the split may have been deleted since
 */
export const loadActiveSplitId = async (): Promise<string | null> => {
    await ensureDbInitialized();
    const stored = await loadAppSettingFromDB<unknown>(ACTIVE_SPLIT_SETTING_KEY);
    return typeof stored === 'string' ? stored : null;
};

/**
 * Save which split is trained at the moment.
 * @param id - The split's id
 * @returns Success status
 */
export const saveActiveSplitId = async (id: string): Promise<boolean> => {
    await ensureDbInitialized();
    return saveAppSettingToDB(ACTIVE_SPLIT_SETTING_KEY, id);
};

/**
 * Add an exercise, or replace the one with its id.
 * @param exercise - The exercise
 * @returns Success status
 */
export const saveExercise = async (exercise: StoredExercise): Promise<boolean> => {
    await ensureDbInitialized();
    return saveExerciseToDB(exercise);
};

/**
 * Load the exercises the user added or changed; the library itself is in `@core/training`.
 * @returns The exercises
 */
export const loadStoredExercises = async (): Promise<StoredExercise[]> => {
    await ensureDbInitialized();
    return loadStoredExercisesFromDB();
};

/**
 * Delete an exercise the user added, or their changes to one of the library.
 * @param id - The exercise's id
 * @returns Success status
 */
export const deleteExercise = async (id: string): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteExerciseFromDB(id);
};
