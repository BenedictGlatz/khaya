import {
    getLatestWeightFromDB,
    loadWeightHistoryFromDB,
    saveWeightEntryToDB,
    getWeightHistoryRange,
    getMonthlyWeightAverages,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== WEIGHT HISTORY ====================

/**
 * Save a weight entry for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {number} weight - Weight value in kg
 * @returns {Promise<*>} Save result
 */
export const saveWeightEntry = async (date, weight) => {
    await ensureDbInitialized();
    return saveWeightEntryToDB(date, weight);
};

/**
 * Load all weight history entries from the database.
 * @returns {Promise<object>} Weight history keyed by date
 */
export const loadWeightHistory = async () => {
    await ensureDbInitialized();
    return loadWeightHistoryFromDB();
};

/**
 * Get the latest weight entry from the database.
 * @returns {Promise<number|null>} Latest weight value or null
 */
export const getLatestWeight = async () => {
    await ensureDbInitialized();
    return getLatestWeightFromDB();
};

/**
 * Get weight history for a specific date range.
 * @param {string} startDate - Start date in 'YYYY-MM-DD' format
 * @param {string} endDate - End date in 'YYYY-MM-DD' format
 * @returns {Promise<object>} Weight entries within the range
 */
export const getWeightRange = async (startDate, endDate) => {
    await ensureDbInitialized();
    return getWeightHistoryRange(startDate, endDate);
};

/**
 * Get monthly weight averages for year view.
 * @returns {Promise<Array>} Monthly averages
 */
export const getMonthlyAverages = async () => {
    await ensureDbInitialized();
    return getMonthlyWeightAverages();
};
