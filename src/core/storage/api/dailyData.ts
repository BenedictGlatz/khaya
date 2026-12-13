import {
    loadAllDailyDataFromDB,
    saveDailyDataToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { DailyData, ISODate } from '../types';

// ==================== DAILY DATA ====================

/**
 * Save daily tracking data for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param data - Daily tracking data
 * @returns Save result
 */
export const saveDailyData = async (date: ISODate, data: DailyData): Promise<boolean> => {
    await ensureDbInitialized();
    return saveDailyDataToDB(date, data);
};

/**
 * Load all daily tracking data from the database.
 * @returns All daily data keyed by date
 */
export const loadAllDailyData = async (): Promise<Record<ISODate, DailyData>> => {
    await ensureDbInitialized();
    return loadAllDailyDataFromDB();
};
