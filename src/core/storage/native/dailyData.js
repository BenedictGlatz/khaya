import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:dailyData');

// ==================== DAILY DATA ====================

/**
 * Saves or replaces daily tracking data for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {object} data - The daily data to store
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveDailyDataToDB = async (date, data) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            `INSERT OR REPLACE INTO daily_data (date, data, updated_at) VALUES (?, ?, ?)`,
            [date, JSON.stringify(data), new Date().toISOString()],
        );
        return true;
    } catch (error) {
        logger.error('Error saving daily data:', error);
        return false;
    }
};

/**
 * Loads all daily tracking data as a date-keyed object.
 * @returns {Promise<object>} Object mapping date strings to their data
 */
export const loadAllDailyDataFromDB = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync('SELECT date, data FROM daily_data ORDER BY date ASC');
        const result = {};
        for (const row of rows) {
            result[row.date] = JSON.parse(row.data);
        }
        return result;
    } catch (error) {
        logger.error('Error loading daily data:', error);
        return {};
    }
};
