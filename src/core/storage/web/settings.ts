import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';

const logger = createLogger('WebDB:settings');

// ==================== APP SETTINGS ====================

/**
 * Saves or replaces an application setting by key.
 * @param key - The setting key
 * @param value - The setting value (serialized as JSON)
 * @returns True if saved successfully, false on error
 */
export const saveAppSettingToDB = async (key: string, value: unknown): Promise<boolean> => {
    try {
        const storageKey = `@fit_fuel_setting_${key}`;
        await AsyncStorage.setItem(storageKey, JSON.stringify(value));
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
        const storageKey = `@fit_fuel_setting_${key}`;
        const json = await AsyncStorage.getItem(storageKey);
        return json ? (JSON.parse(json) as T) : null;
    } catch (error) {
        logger.error('Error loading app setting:', error);
        return null;
    }
};
