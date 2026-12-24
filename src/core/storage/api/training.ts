import type { MuscleFocuses } from '@core/training/bestSets';
import { rhythmDaysOf } from '@core/training/rhythmDays';
import type { RhythmDays } from '@core/training/rhythmDays';
import { activeSplitOf } from '@core/training/trainingWeek';
import { toLocalISODate } from '@core/utils/dates';
import type { StoredExercise, TrainingSplit, Workout } from '@core/training/types';
import {
    deleteExerciseFromDB, deleteTrainingSplitFromDB, deleteWorkoutFromDB, loadAppSettingFromDB, loadStoredExercisesFromDB, loadTrainingSplitsFromDB,
    loadWorkoutsFromDB, saveAppSettingToDB, saveExerciseToDB, saveTrainingSplitToDB, saveWorkoutToDB,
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

// Synced as '@fit_fuel_setting_muscle_focus' on the web.
const MUSCLE_FOCUS_SETTING_KEY = 'muscle_focus';

/**
 * Load which muscles are the user's weak and strong points.
 * @returns The muscles with a focus
 */
export const loadMuscleFocuses = async (): Promise<MuscleFocuses> => {
    await ensureDbInitialized();
    return (await loadAppSettingFromDB<MuscleFocuses>(MUSCLE_FOCUS_SETTING_KEY)) ?? {};
};

/**
 * Save which muscles are the user's weak and strong points.
 * @param focuses - Every muscle with a focus
 * @returns Success status
 */
export const saveMuscleFocuses = async (focuses: MuscleFocuses): Promise<boolean> => {
    await ensureDbInitialized();
    return saveAppSettingToDB(MUSCLE_FOCUS_SETTING_KEY, focuses);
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

/**
 * Add a workout, or replace the one with its id.
 * @param workout - The workout
 * @returns Success status
 */
export const saveWorkout = async (workout: Workout): Promise<boolean> => {
    await ensureDbInitialized();
    return saveWorkoutToDB(workout);
};

/**
 * Load every workout, also the one under way.
 * @returns The workouts, the oldest first
 */
export const loadWorkouts = async (): Promise<Workout[]> => {
    await ensureDbInitialized();
    return loadWorkoutsFromDB();
};

/**
 * The training and rest days the plan in use gives as a rhythm, for calories and water (ADR 0060).
 * @returns The days as of today, or null when the weekdays of the profile decide
 */
export const loadRhythmDays = async (): Promise<RhythmDays | null> => {
    const [splits, activeId, workouts] = await Promise.all([loadTrainingSplits(), loadActiveSplitId(), loadWorkouts()]);
    return rhythmDaysOf(activeSplitOf(splits, activeId), workouts, toLocalISODate(new Date()));
};

/**
 * Delete a workout.
 * @param id - The workout's id
 * @returns Success status
 */
export const deleteWorkout = async (id: string): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteWorkoutFromDB(id);
};
