import entryStore from '../entryStore';
import type { DayTargets } from '@core/calculations';
import { createLogger } from '@core/logger';
import type { ISODate } from '../types';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:dayTargets');

// ==================== DAY TARGETS ====================

const loadAll = async (): Promise<Record<ISODate, unknown>> => {
    const json = await entryStore.getItem(STORAGE_KEYS.DAY_TARGETS);
    return json ? (JSON.parse(json) as Record<ISODate, unknown>) : {};
};

/**
 * Saves the targets of some days, in place of what was kept for them.
 * @param records - The targets by day
 * @returns True if saved
 */
export const saveDayTargetsToDB = async (records: Record<ISODate, DayTargets>): Promise<boolean> => {
    try {
        await entryStore.setItem(STORAGE_KEYS.DAY_TARGETS, JSON.stringify({ ...(await loadAll()), ...records }));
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
        return await loadAll();
    } catch (error) {
        logger.error('Error loading day targets:', error);
        return {};
    }
};
