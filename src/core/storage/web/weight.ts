import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';
import type {
    BodyFatReading, ISODate, ISODateTime, MonthlyWeightAverage, WeightDeletions, WeightEntry, WeightHistory, WeightRecord, WeightSource,
} from '../types';

const logger = createLogger('WebDB:weight');

// ==================== WEIGHT HISTORY ====================

/**
 * Saves or replaces a weight entry for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param weight - The weight value
 * @param [timestamp] - ISO timestamp; defaults to now
 * @param [source] - Where the weigh-in came from; typed in unless said otherwise
 * @param [bodyFat] - The day's body fat; left out keeps the one saved, null removes it
 * @returns True if saved successfully, false on error
 */
export const saveWeightEntryToDB = async (
    date: ISODate,
    weight: number,
    timestamp: ISODateTime | null = null,
    source: WeightSource = 'manual',
    bodyFat?: BodyFatReading | null,
): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        const history: WeightHistory = json ? JSON.parse(json) : {};
        const record: WeightRecord = { weight: parseFloat(String(weight)), timestamp: timestamp || new Date().toISOString(), source };
        // A new weight for the day keeps the body fat measured that day unless told otherwise.
        const keptBodyFat = bodyFat === undefined ? history[date]?.bodyFat : bodyFat;
        if (keptBodyFat) record.bodyFat = keptBodyFat;
        history[date] = record;
        await AsyncStorage.setItem(STORAGE_KEYS.WEIGHT_HISTORY, JSON.stringify(history));
        return true;
    } catch (error) {
        logger.error('Error saving weight:', error);
        return false;
    }
};

/**
 * Deletes the weigh-in of a day, and notes when, so the Apple Health import
 * does not bring it back (#259).
 * @param date - The day (YYYY-MM-DD)
 * @returns True if deleted (or there was none), false on error
 */
export const deleteWeightEntryFromDB = async (date: ISODate): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        const history: WeightHistory = json ? JSON.parse(json) : {};
        delete history[date];
        await AsyncStorage.setItem(STORAGE_KEYS.WEIGHT_HISTORY, JSON.stringify(history));
        const deletions = await loadWeightDeletionsFromDB();
        deletions[date] = new Date().toISOString();
        await AsyncStorage.setItem(STORAGE_KEYS.WEIGHT_DELETIONS, JSON.stringify(deletions));
        return true;
    } catch (error) {
        logger.error('Error deleting weight:', error);
        return false;
    }
};

/**
 * Loads the days whose weigh-in was deleted, with when.
 * @returns Deletion times keyed by date
 */
export const loadWeightDeletionsFromDB = async (): Promise<WeightDeletions> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_DELETIONS);
        return json ? (JSON.parse(json) as WeightDeletions) : {};
    } catch (error) {
        logger.error('Error loading weight deletions:', error);
        return {};
    }
};

/**
 * Loads the entire weight history as a date-keyed object.
 * @returns Object mapping date strings to weight and timestamp
 */
export const loadWeightHistoryFromDB = async (): Promise<WeightHistory> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        return json ? (JSON.parse(json) as WeightHistory) : {};
    } catch (error) {
        logger.error('Error loading weight history:', error);
        return {};
    }
};

/**
 * Retrieves the most recent weight entry.
 * @returns The latest weight entry, or null if none exists
 */
export const getLatestWeightFromDB = async (): Promise<WeightEntry | null> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        if (!json) return null;
        const history = JSON.parse(json) as WeightHistory;
        const latestDate = Object.keys(history).sort().reverse()[0];
        const latest = latestDate ? history[latestDate] : undefined;
        return latestDate && latest ? { date: latestDate, ...latest } : null;
    } catch (error) {
        logger.error('Error getting latest weight:', error);
        return null;
    }
};

/**
 * Retrieves weight entries within a date range.
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns Array of weight entry objects
 */
export const getWeightHistoryRange = async (startDate: ISODate, endDate: ISODate): Promise<WeightEntry[]> => {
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
 * @returns Array of monthly average objects in chronological order
 */
export const getMonthlyWeightAverages = async (): Promise<MonthlyWeightAverage[]> => {
    try {
        const history = await loadWeightHistoryFromDB();
        const monthlyData: Record<string, { total: number; count: number }> = {};

        for (const [date, data] of Object.entries(history)) {
            const bucket = (monthlyData[date.substring(0, 7)] ??= { total: 0, count: 0 });
            bucket.total += data.weight;
            bucket.count++;
        }

        // `entries` matches what the native backend's SQL query returns.
        return Object.entries(monthlyData)
            .map(([month, data]) => ({ month, avg_weight: data.total / data.count, entries: data.count }))
            .sort((a, b) => b.month.localeCompare(a.month))
            .slice(0, 12)
            .reverse();
    } catch (error) {
        logger.error('Error getting monthly averages:', error);
        return [];
    }
};
