import {
    getLatestWeightFromDB,
    loadWeightHistoryFromDB,
    saveWeightEntryToDB,
    getWeightHistoryRange,
    getMonthlyWeightAverages,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { ISODate, MonthlyWeightAverage, WeightEntry, WeightHistory } from '../types';

// ==================== WEIGHT HISTORY ====================

/**
 * Save a weight entry for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param weight - Weight value in kg
 * @returns Save result
 */
export const saveWeightEntry = async (date: ISODate, weight: number): Promise<boolean> => {
    await ensureDbInitialized();
    return saveWeightEntryToDB(date, weight);
};

/**
 * Load all weight history entries from the database.
 * @returns Weight history keyed by date
 */
export const loadWeightHistory = async (): Promise<WeightHistory> => {
    await ensureDbInitialized();
    return loadWeightHistoryFromDB();
};

/**
 * Get the latest weight entry from the database.
 * @returns The latest weigh-in with its date, or null if there is none
 */
export const getLatestWeight = async (): Promise<WeightEntry | null> => {
    await ensureDbInitialized();
    return getLatestWeightFromDB();
};

/**
 * Get weight history for a specific date range.
 * @param startDate - Start date in 'YYYY-MM-DD' format
 * @param endDate - End date in 'YYYY-MM-DD' format
 * @returns Weight entries within the range
 */
export const getWeightRange = async (startDate: ISODate, endDate: ISODate): Promise<WeightEntry[]> => {
    await ensureDbInitialized();
    return getWeightHistoryRange(startDate, endDate);
};

/**
 * Get monthly weight averages for year view.
 * @returns Monthly averages
 */
export const getMonthlyAverages = async (): Promise<MonthlyWeightAverage[]> => {
    await ensureDbInitialized();
    return getMonthlyWeightAverages();
};
