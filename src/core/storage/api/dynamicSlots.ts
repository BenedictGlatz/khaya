import {
    loadDynamicSlotsFromDB,
    saveDynamicSlotsToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { ISODate } from '../types';

// ==================== DYNAMIC SLOTS ====================

/**
 * Save dynamic meal slots for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param slots - Keys of the snack slots shown that day
 * @returns Save result
 */
export const saveDynamicSlots = async (date: ISODate, slots: string[]): Promise<boolean> => {
    await ensureDbInitialized();
    return saveDynamicSlotsToDB(date, slots);
};

/**
 * Load dynamic meal slots for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns Keys of the snack slots shown that day
 */
export const loadDynamicSlots = async (date: ISODate): Promise<string[]> => {
    await ensureDbInitialized();
    return loadDynamicSlotsFromDB(date);
};
