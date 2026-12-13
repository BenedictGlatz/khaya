import {
    deleteWeekPresetFromDB,
    getWeekMealDataFromDB,
    loadAllWeekPresetsFromDB,
    saveWeekPresetToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { ISODate, SaveResult, WeekPreset, WeekPresetDays, WeekPresetInput } from '../types';

// ==================== WEEK PRESETS ====================

/**
 * Save a week preset to the database.
 * @param preset - Week preset data
 * @returns Save result
 */
export const saveWeekPreset = async (preset: WeekPresetInput): Promise<SaveResult<string>> => {
    await ensureDbInitialized();
    return saveWeekPresetToDB(preset);
};

/**
 * Load all week presets from the database.
 * @returns Array of all week presets
 */
export const loadAllWeekPresets = async (): Promise<WeekPreset[]> => {
    await ensureDbInitialized();
    return loadAllWeekPresetsFromDB();
};

/**
 * Delete a week preset by ID.
 * @param id - Preset ID
 * @returns Delete result
 */
export const deleteWeekPreset = async (id: string): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteWeekPresetFromDB(id);
};

/**
 * Get meal data for a set of dates (used for week preset export).
 * @param dates - Array of date strings in 'YYYY-MM-DD' format
 * @returns Dish ids per slot, keyed by the date's position in `dates` ('0', '1', …)
 */
export const getWeekMealData = async (dates: ISODate[]): Promise<WeekPresetDays> => {
    await ensureDbInitialized();
    return getWeekMealDataFromDB(dates);
};
