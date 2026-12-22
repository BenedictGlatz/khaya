import {
    getLatestWeightFromDB,
    loadWeightHistoryFromDB,
    saveWeightEntryToDB,
    getWeightHistoryRange,
    getMonthlyWeightAverages,
    deleteWeightEntryFromDB,
    loadWeightDeletionsFromDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import { loadUserProfile } from './profile';
import type { BodyFatReading, ISODate, MonthlyWeightAverage, WeightDeletions, WeightEntry, WeightHistory, WeightSource } from '../types';

// ==================== WEIGHT HISTORY ====================

/**
 * Save a weight entry for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param weight - Weight value in kg
 * @param source - Where it came from; typed in unless said otherwise
 * @param bodyFat - The day's body fat (#319); left out keeps the one saved, null removes it
 * @returns Save result
 */
export const saveWeightEntry = async (
    date: ISODate,
    weight: number,
    source: WeightSource = 'manual',
    bodyFat?: BodyFatReading | null,
): Promise<boolean> => {
    await ensureDbInitialized();
    return saveWeightEntryToDB(date, weight, null, source, bodyFat);
};

/**
 * Delete the weigh-in of a day; the Apple Health import does not bring it back.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns True if deleted
 */
export const deleteWeightEntry = async (date: ISODate): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteWeightEntryFromDB(date);
};

/**
 * Load the days whose weigh-in was deleted, with when.
 * @returns Deletion times keyed by date
 */
export const loadWeightDeletions = async (): Promise<WeightDeletions> => {
    await ensureDbInitialized();
    return loadWeightDeletionsFromDB();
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
 * The current body weight: the latest weigh-in, else the weight given at setup.
 * @returns The weight in kg, or null when neither is known
 */
export const loadBodyWeight = async (): Promise<number | null> => {
    const latest = await getLatestWeight();
    if (latest) return latest.weight;
    return (await loadUserProfile())?.weight ?? null;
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
