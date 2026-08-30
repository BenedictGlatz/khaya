import {
    loadDynamicSlotsFromDB,
    saveDynamicSlotsToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== DYNAMIC SLOTS ====================

/**
 * Save dynamic meal slots for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {Array} slots - Array of dynamic slot configurations
 * @returns {Promise<*>} Save result
 */
export const saveDynamicSlots = async (date, slots) => {
    await ensureDbInitialized();
    return saveDynamicSlotsToDB(date, slots);
};

/**
 * Load dynamic meal slots for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @returns {Promise<Array>} Dynamic slot configurations
 */
export const loadDynamicSlots = async (date) => {
    await ensureDbInitialized();
    return loadDynamicSlotsFromDB(date);
};
