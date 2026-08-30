import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:dynamicSlots');

// ==================== DYNAMIC SLOTS ====================

/**
 * Saves or replaces the dynamic meal slots configuration for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {Array} slots - Array of dynamic slot definitions
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveDynamicSlotsToDB = async (date, slots) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            'INSERT OR REPLACE INTO dynamic_slots (date, slots_json) VALUES (?, ?)',
            [date, JSON.stringify(slots)],
        );
        return true;
    } catch (error) {
        logger.error('Error saving dynamic slots:', error);
        return false;
    }
};

/**
 * Loads the dynamic meal slots configuration for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @returns {Promise<Array>} Array of dynamic slot definitions, or empty array if none
 */
export const loadDynamicSlotsFromDB = async (date) => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync(
            'SELECT slots_json FROM dynamic_slots WHERE date = ?',
            [date],
        );
        return row ? JSON.parse(row.slots_json) : [];
    } catch (error) {
        logger.error('Error loading dynamic slots:', error);
        return [];
    }
};
