import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:settings');

// ==================== APP SETTINGS ====================

/**
 * Saves or replaces an application setting by key.
 * @param key - The setting key
 * @param value - The setting value (serialized as JSON)
 * @returns True if saved successfully, false on error
 */
export const saveAppSettingToDB = async (key: string, value: unknown): Promise<boolean> => {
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
 * @param key - The setting key to retrieve
 * @returns The parsed setting value, or null if not found
 */
export const loadAppSettingFromDB = async <T = unknown>(key: string): Promise<T | null> => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync<{ value: string }>(
            'SELECT value FROM app_settings WHERE key = ?',
            [key],
        );
        return row ? (JSON.parse(row.value) as T) : null;
    } catch (error) {
        logger.error('Error loading app setting:', error);
        return null;
    }
};
