import {
    loadAllDailyDataFromDB,
    saveDailyDataToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== DAILY DATA ====================

/**
 * Save daily tracking data for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {object} data - Daily tracking data
 * @returns {Promise<*>} Save result
 */
export const saveDailyData = async (date, data) => {
    await ensureDbInitialized();
    return saveDailyDataToDB(date, data);
};

/**
 * Load all daily tracking data from the database.
 * @returns {Promise<object>} All daily data keyed by date
 */
export const loadAllDailyData = async () => {
    await ensureDbInitialized();
    return loadAllDailyDataFromDB();
};
