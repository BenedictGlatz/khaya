import type { DayTargets } from '@core/calculations';
import { createLogger } from '@core/logger';
import type { ISODate } from '../types';
import { getDatabase } from './connection';

const logger = createLogger('DB:dayTargets');

// ==================== DAY TARGETS ====================

/**
 * Saves the targets of some days, in place of what was kept for them.
 * @param records - The targets by day
 * @returns True if saved
 */
export const saveDayTargetsToDB = async (records: Record<ISODate, DayTargets>): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.withTransactionAsync(async () => {
            for (const [date, targets] of Object.entries(records)) {
                await database.runAsync('INSERT OR REPLACE INTO day_targets (date, data) VALUES (?, ?)', [date, JSON.stringify(targets)]);
            }
        });
        return true;
    } catch (error) {
        logger.error('Error saving day targets:', error);
        return false;
    }
};

/**
 * Loads the targets of every day that has some.
 * @returns The stored records by day, unchecked
 */
export const loadDayTargetsFromDB = async (): Promise<Record<ISODate, unknown>> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<{ date: ISODate; data: string }>('SELECT date, data FROM day_targets ORDER BY date ASC');
        return Object.fromEntries(rows.map(row => [row.date, JSON.parse(row.data) as unknown]));
    } catch (error) {
        logger.error('Error loading day targets:', error);
        return {};
    }
};
