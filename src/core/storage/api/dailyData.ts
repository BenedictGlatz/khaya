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

// ==================== WATER ====================

/**
 * How many glasses of water were drunk on a day (#257), kept in the day's tracking data.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns The glasses, 0 when none are noted
 */
export const loadWaterGlasses = async (date: ISODate): Promise<number> => {
    const day = (await loadAllDailyData())[date];
    const glasses = day?.waterGlasses;
    return typeof glasses === 'number' && Number.isFinite(glasses) && glasses > 0 ? Math.floor(glasses) : 0;
};

/**
 * Note how many glasses of water were drunk on a day, keeping the day's other tracking data.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param glasses - The glasses drunk that day
 * @returns Save result
 */
export const saveWaterGlasses = async (date: ISODate, glasses: number): Promise<boolean> => {
    const day = (await loadAllDailyData())[date] ?? {};
    return saveDailyData(date, { ...day, waterGlasses: Math.max(0, Math.floor(glasses)) });
};
