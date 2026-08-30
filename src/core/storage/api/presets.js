import {
    deleteWeekPresetFromDB,
    getWeekMealDataFromDB,
    loadAllWeekPresetsFromDB,
    saveWeekPresetToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== WEEK PRESETS ====================

/**
 * Save a week preset to the database.
 * @param {object} preset - Week preset data
 * @returns {Promise<*>} Save result
 */
export const saveWeekPreset = async (preset) => {
    await ensureDbInitialized();
    return saveWeekPresetToDB(preset);
};

/**
 * Load all week presets from the database.
 * @returns {Promise<Array>} Array of all week presets
 */
export const loadAllWeekPresets = async () => {
    await ensureDbInitialized();
    return loadAllWeekPresetsFromDB();
};

/**
 * Delete a week preset by ID.
 * @param {number} id - Preset ID
 * @returns {Promise<*>} Delete result
 */
export const deleteWeekPreset = async (id) => {
    await ensureDbInitialized();
    return deleteWeekPresetFromDB(id);
};

/**
 * Get meal data for a set of dates (used for week preset export).
 * @param {Array<string>} dates - Array of date strings in 'YYYY-MM-DD' format
 * @returns {Promise<object>} Meal data keyed by date
 */
export const getWeekMealData = async (dates) => {
    await ensureDbInitialized();
    return getWeekMealDataFromDB(dates);
};
