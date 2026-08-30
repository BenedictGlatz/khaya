import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:settings');

// ==================== APP SETTINGS ====================

/**
 * Saves or replaces an application setting by key.
 * @param {string} key - The setting key
 * @param {*} value - The setting value (serialized as JSON)
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveAppSettingToDB = async (key, value) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
            [key, JSON.stringify(value)],
        );
        return true;
    } catch (error) {
        logger.error('Error saving app setting:', error);
        return false;
    }
};

/**
 * Loads an application setting by key.
 * @param {string} key - The setting key to retrieve
 * @returns {Promise<*>} The parsed setting value, or null if not found
 */
export const loadAppSettingFromDB = async (key) => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync(
            'SELECT value FROM app_settings WHERE key = ?',
            [key],
        );
        return row ? JSON.parse(row.value) : null;
    } catch (error) {
        logger.error('Error loading app setting:', error);
        return null;
    }
};
