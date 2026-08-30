import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:dailyData');

// ==================== DAILY DATA ====================

/**
 * Saves or replaces daily tracking data for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {object} data - The daily data to store
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveDailyDataToDB = async (date, data) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        const allData = json ? JSON.parse(json) : {};
        allData[date] = data;
        await AsyncStorage.setItem(STORAGE_KEYS.DAILY_DATA, JSON.stringify(allData));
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
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        return json ? JSON.parse(json) : {};
    } catch (error) {
        logger.error('Error loading daily data:', error);
        return {};
    }
};
