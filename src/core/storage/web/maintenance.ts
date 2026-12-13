import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';
import type { BackupContents, DatabaseStats } from '../types';

const logger = createLogger('WebDB:maintenance');

// ==================== UTILITY ====================

// Every key of the app's data starts with this; per-day snack slots and app
// settings add the date or setting name to it.
const DATA_KEY_PREFIX = '@fit_fuel_';
// Flags of one-time imports; removing them would only make those run again.
const MIGRATION_FLAG_SUFFIX = '_migration_complete';

// The keys that hold user data: everything of the app's except the import flags.
const listDataKeys = async (): Promise<string[]> => {
    const allKeys = await AsyncStorage.getAllKeys();
    return allKeys.filter(key => key.startsWith(DATA_KEY_PREFIX) && !key.endsWith(MIGRATION_FLAG_SUFFIX));
};

/**
 * Deletes every piece of user data from AsyncStorage: profile, weights,
 * ingredients, dishes, meal plans, presets, snack slots and app settings.
 * Theme and language are device preferences under other keys, and stay.
 * @returns True if cleared successfully, false on error
 */
export const clearAllDataFromDB = async (): Promise<boolean> => {
    try {
        await AsyncStorage.multiRemove(await listDataKeys());
        return true;
    } catch (error) {
        logger.error('Error clearing data:', error);
        return false;
    }
};

/**
 * Reads every user-data entry, as stored, for a backup.
 * @returns The entries by key, or null on error
 */
export const exportAllDataFromDB = async (): Promise<BackupContents | null> => {
    try {
        const pairs = await AsyncStorage.multiGet(await listDataKeys());
        const entries: Record<string, string> = {};
        for (const [key, value] of pairs) {
            if (value !== null) entries[key] = value;
        }
        return { platform: 'web', entries };
    } catch (error) {
        logger.error('Error exporting data:', error);
        return null;
    }
};

/**
 * Retrieves database statistics including entry counts and profile status.
 * @returns Stats object, or null on error
 */
export const getDatabaseStats = async (): Promise<DatabaseStats | null> => {
    try {
        const profileJson = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
        const weightJson = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        const dailyJson = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        const ingredientsJson = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);

        return {
            weightEntries: weightJson ? Object.keys(JSON.parse(weightJson)).length : 0,
            dailyEntries: dailyJson ? Object.keys(JSON.parse(dailyJson)).length : 0,
            hasProfile: !!profileJson,
            ingredientsCount: ingredientsJson ? (JSON.parse(ingredientsJson) as unknown[]).length : 0,
            platform: 'web (AsyncStorage)',
        };
    } catch (error) {
        logger.error('Error getting stats:', error);
        return null;
    }
};
