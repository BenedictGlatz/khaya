import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import type { DailyData, ISODate } from '../types';

const logger = createLogger('DB:dailyData');

// ==================== DAILY DATA ====================

/**
 * Saves or replaces daily tracking data for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param data - The daily data to store
 * @returns True if saved successfully, false on error
 */
export const saveDailyDataToDB = async (date: ISODate, data: DailyData): Promise<boolean> => {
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
 * @returns Object mapping date strings to their data
 */
export const loadAllDailyDataFromDB = async (): Promise<Record<ISODate, DailyData>> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<{ date: ISODate; data: string }>('SELECT date, data FROM daily_data ORDER BY date ASC');
        const result: Record<ISODate, DailyData> = {};
        for (const row of rows) {
            result[row.date] = JSON.parse(row.data) as DailyData;
        }
        return result;
    } catch (error) {
        logger.error('Error loading daily data:', error);
        return {};
    }
};
