import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';
import type { DailyData, ISODate } from '../types';

const logger = createLogger('WebDB:dailyData');

// ==================== DAILY DATA ====================

/**
 * Saves or replaces daily tracking data for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param data - The daily data to store
 * @returns True if saved successfully, false on error
 */
export const saveDailyDataToDB = async (date: ISODate, data: DailyData): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        const allData: Record<ISODate, DailyData> = json ? JSON.parse(json) : {};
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
 * @returns Object mapping date strings to their data
 */
export const loadAllDailyDataFromDB = async (): Promise<Record<ISODate, DailyData>> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        return json ? JSON.parse(json) : {};
    } catch (error) {
        logger.error('Error loading daily data:', error);
        return {};
    }
};
