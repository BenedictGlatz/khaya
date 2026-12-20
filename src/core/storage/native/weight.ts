import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import type {
    BodyFatReading, BodyFatSource, ISODate, ISODateTime, MonthlyWeightAverage, WeightDeletions, WeightEntry, WeightHistory, WeightSource,
} from '../types';

const logger = createLogger('DB:weight');

// A row of weight_history; `source` is null on rows saved before #259, the body fat on days without one (#319).
interface WeightRow {
    date: ISODate;
    weight: number;
    timestamp: ISODateTime;
    source: WeightSource | null;
    body_fat: number | null;
    body_fat_source: BodyFatSource | null;
}

const WEIGHT_COLUMNS = 'date, weight, timestamp, source, body_fat, body_fat_source';

// A row as the app's weigh-in, leaving out an unknown source and a missing body fat.
const toWeightEntry = (row: WeightRow): WeightEntry => {
    const entry: WeightEntry = { date: row.date, weight: row.weight, timestamp: row.timestamp };
    if (row.source) entry.source = row.source;
    if (row.body_fat !== null && row.body_fat !== undefined) {
        entry.bodyFat = { percent: row.body_fat, source: row.body_fat_source ?? 'manual' };
    }
    return entry;
};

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
        const database = await getDatabase();
        // A new weight for the day keeps the body fat measured that day unless told otherwise.
        let keptBodyFat = bodyFat ?? null;
        if (bodyFat === undefined) {
            const existing = await database.getFirstAsync<WeightRow>(`SELECT ${WEIGHT_COLUMNS} FROM weight_history WHERE date = ?`, [date]);
            keptBodyFat = existing ? toWeightEntry(existing).bodyFat ?? null : null;
        }
        await database.runAsync(
            `INSERT OR REPLACE INTO weight_history (date, weight, timestamp, source, body_fat, body_fat_source) VALUES (?, ?, ?, ?, ?, ?)`,
            [date, weight, timestamp || new Date().toISOString(), source, keptBodyFat?.percent ?? null, keptBodyFat?.source ?? null],
        );
        return true;
    } catch (error) {
        logger.error('Error saving weight:', error);
        return false;
    }
};

/**
 * Deletes the weigh-in of a day, and notes when (#259), as the web backend
 * does for its Apple Health import.
 * @param date - The day (YYYY-MM-DD)
 * @returns True if deleted (or there was none), false on error
 */
export const deleteWeightEntryFromDB = async (date: ISODate): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.withTransactionAsync(async () => {
            await database.runAsync('DELETE FROM weight_history WHERE date = ?', [date]);
            await database.runAsync(
                'INSERT OR REPLACE INTO weight_deletions (date, deleted_at) VALUES (?, ?)',
                [date, new Date().toISOString()],
            );
        });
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
        const database = await getDatabase();
        const rows = await database.getAllAsync<{ date: ISODate; deleted_at: ISODateTime }>('SELECT date, deleted_at FROM weight_deletions');
        const deletions: WeightDeletions = {};
        for (const row of rows) deletions[row.date] = row.deleted_at;
        return deletions;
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
        const database = await getDatabase();
        const rows = await database.getAllAsync<WeightRow>(`SELECT ${WEIGHT_COLUMNS} FROM weight_history ORDER BY date ASC`);
        const history: WeightHistory = {};
        for (const row of rows) {
            const { date, ...record } = toWeightEntry(row);
            history[date] = record;
        }
        return history;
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
        const database = await getDatabase();
        const row = await database.getFirstAsync<WeightRow>(`SELECT ${WEIGHT_COLUMNS} FROM weight_history ORDER BY date DESC LIMIT 1`);
        return row ? toWeightEntry(row) : null;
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
        const database = await getDatabase();
        const rows = await database.getAllAsync<WeightRow>(
            `SELECT ${WEIGHT_COLUMNS} FROM weight_history WHERE date >= ? AND date <= ? ORDER BY date ASC`,
            [startDate, endDate],
        );
        return rows.map(toWeightEntry);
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
        const database = await getDatabase();
        const rows = await database.getAllAsync<MonthlyWeightAverage>(`
            SELECT strftime('%Y-%m', date) as month, AVG(weight) as avg_weight, COUNT(*) as entries
            FROM weight_history GROUP BY strftime('%Y-%m', date) ORDER BY month DESC LIMIT 12
        `);
        return rows.reverse();
    } catch (error) {
        logger.error('Error getting monthly averages:', error);
        return [];
    }
};
