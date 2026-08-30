import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:weight');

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
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        const history = json ? JSON.parse(json) : {};
        history[date] = { weight: parseFloat(weight), timestamp: timestamp || new Date().toISOString() };
        await AsyncStorage.setItem(STORAGE_KEYS.WEIGHT_HISTORY, JSON.stringify(history));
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
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        return json ? JSON.parse(json) : {};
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
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        if (!json) return null;
        const history = JSON.parse(json);
        const dates = Object.keys(history).sort().reverse();
        return dates.length > 0 ? { date: dates[0], ...history[dates[0]] } : null;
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
        const history = await loadWeightHistoryFromDB();
        return Object.entries(history)
            .filter(([date]) => date >= startDate && date <= endDate)
            .map(([date, data]) => ({ date, ...data }))
            .sort((a, b) => a.date.localeCompare(b.date));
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
        const history = await loadWeightHistoryFromDB();
        const monthlyData = {};

        for (const [date, data] of Object.entries(history)) {
            const month = date.substring(0, 7);
            if (!monthlyData[month]) {
                monthlyData[month] = { total: 0, count: 0 };
            }
            monthlyData[month].total += data.weight;
            monthlyData[month].count++;
        }

        return Object.entries(monthlyData)
            .map(([month, data]) => ({ month, avg_weight: data.total / data.count }))
            .sort((a, b) => b.month.localeCompare(a.month))
            .slice(0, 12)
            .reverse();
    } catch (error) {
        logger.error('Error getting monthly averages:', error);
        return [];
    }
};
