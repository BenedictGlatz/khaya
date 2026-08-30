import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:weight');

// ==================== WEIGHT HISTORY ====================

/**
 * Saves or replaces a weight entry for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {number} weight - The weight value
 * @param {string|null} [timestamp] - ISO timestamp; defaults to now
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveWeightEntryToDB = async (date, weight, timestamp = null) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            `INSERT OR REPLACE INTO weight_history (date, weight, timestamp) VALUES (?, ?, ?)`,
            [date, weight, timestamp || new Date().toISOString()],
        );
        return true;
    } catch (error) {
        logger.error('Error saving weight:', error);
        return false;
    }
};

/**
 * Loads the entire weight history as a date-keyed object.
 * @returns {Promise<object>} Object mapping date strings to weight and timestamp
 */
export const loadWeightHistoryFromDB = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync('SELECT date, weight, timestamp FROM weight_history ORDER BY date ASC');
        const history = {};
        for (const row of rows) {
            history[row.date] = { weight: row.weight, timestamp: row.timestamp };
        }
        return history;
    } catch (error) {
        logger.error('Error loading weight history:', error);
        return {};
    }
};

/**
 * Retrieves the most recent weight entry.
 * @returns {Promise<object|null>} The latest weight entry, or null if none exists
 */
export const getLatestWeightFromDB = async () => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync('SELECT date, weight, timestamp FROM weight_history ORDER BY date DESC LIMIT 1');
        return row ? { date: row.date, weight: row.weight, timestamp: row.timestamp } : null;
    } catch (error) {
        logger.error('Error getting latest weight:', error);
        return null;
    }
};

/**
 * Retrieves weight entries within a date range.
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<Array>} Array of weight entry objects
 */
export const getWeightHistoryRange = async (startDate, endDate) => {
    try {
        const database = await getDatabase();
        return await database.getAllAsync(
            'SELECT date, weight, timestamp FROM weight_history WHERE date >= ? AND date <= ? ORDER BY date ASC',
            [startDate, endDate],
        );
    } catch (error) {
        logger.error('Error getting weight range:', error);
        return [];
    }
};

/**
 * Calculates monthly average weights for the last 12 months.
 * @returns {Promise<Array>} Array of monthly average objects in chronological order
 */
export const getMonthlyWeightAverages = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT strftime('%Y-%m', date) as month, AVG(weight) as avg_weight, COUNT(*) as entries
            FROM weight_history GROUP BY strftime('%Y-%m', date) ORDER BY month DESC LIMIT 12
        `);
        return rows.reverse();
    } catch (error) {
        logger.error('Error getting monthly averages:', error);
        return [];
    }
};
