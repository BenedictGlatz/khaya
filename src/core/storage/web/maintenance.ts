import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';
import type { BackupContents, DataEntryChanges, DataReset, DatabaseStats } from '../types';

const logger = createLogger('WebDB:maintenance');

// ==================== UTILITY ====================

// Every key of the app's data starts with this; per-day snack slots and app
// settings add the date or setting name to it.
const DATA_KEY_PREFIX = '@fit_fuel_';
// Flags of one-time imports; removing them would only make those run again.
const MIGRATION_FLAG_SUFFIX = '_migration_complete';

// Whether a key holds user data: any of the app's keys except the import flags.
const isDataKey = (key: string): boolean => key.startsWith(DATA_KEY_PREFIX) && !key.endsWith(MIGRATION_FLAG_SUFFIX);

const listDataKeys = async (): Promise<string[]> => (await AsyncStorage.getAllKeys()).filter(isDataKey);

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

// The snack slots added to a day are stored per day, under this prefix and the date.
const DYNAMIC_SLOTS_PREFIX = '@fit_fuel_dynamic_slots_';

// The app setting holding the store section names.
const SECTION_NAMES_KEY = '@fit_fuel_setting_section_names';

// The entries each reset removes besides the per-day snack slots, which every
// reset removes. A reset takes along what is built on its part (see DataReset).
const DISH_KEYS = [STORAGE_KEYS.MEAL_PLANS, STORAGE_KEYS.DISHES, STORAGE_KEYS.WEEK_PRESETS];
const RESET_KEYS: Record<DataReset, readonly string[]> = {
    planner: [STORAGE_KEYS.MEAL_PLANS],
    dishes: DISH_KEYS,
    // Store sections only sort ingredients, so they go with them (#237).
    ingredients: [...DISH_KEYS, STORAGE_KEYS.INGREDIENTS, SECTION_NAMES_KEY],
};

/**
 * Deletes one part of the data and what is built on it.
 * @param part - Which part to reset
 * @returns True if reset, false on error
 */
export const resetDataInDB = async (part: DataReset): Promise<boolean> => {
    try {
        const slotKeys = (await listDataKeys()).filter(key => key.startsWith(DYNAMIC_SLOTS_PREFIX));
        await AsyncStorage.multiRemove([...RESET_KEYS[part], ...slotKeys]);
        return true;
    } catch (error) {
        logger.error('Error resetting data:', error);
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
 * Replaces all user data with a backup's entries. Keys that are not the app's
 * data keys, and values that are not text, are skipped.
 * @param contents - The backup's data; it must come from web
 * @returns True if restored, false for an iOS or Android backup or on error
 */
export const importAllDataToDB = async (contents: BackupContents): Promise<boolean> => {
    if (contents.platform !== 'web') return false;
    try {
        const entries: Array<[string, string]> = [];
        for (const [key, value] of Object.entries(contents.entries)) {
            if (isDataKey(key) && typeof value === 'string') entries.push([key, value]);
        }
        await AsyncStorage.multiRemove(await listDataKeys());
        await AsyncStorage.multiSet(entries);
        return true;
    } catch (error) {
        logger.error('Error importing data:', error);
        return false;
    }
};

/**
 * Writes the cloud sync's changes: sets every key given a text and removes
 * every key given null. Keys that are not the app's data keys are skipped.
 * @param changes - The new text of each changed key, or null to remove it
 * @returns True if written, false on error
 */
export const applyDataEntriesToDB = async (changes: DataEntryChanges): Promise<boolean> => {
    try {
        const toSet: Array<[string, string]> = [];
        const toRemove: string[] = [];
        for (const [key, value] of Object.entries(changes)) {
            if (!isDataKey(key)) continue;
            if (value === null) {
                toRemove.push(key);
            } else {
                toSet.push([key, value]);
            }
        }
        if (toRemove.length > 0) await AsyncStorage.multiRemove(toRemove);
        if (toSet.length > 0) await AsyncStorage.multiSet(toSet);
        return true;
    } catch (error) {
        logger.error('Error applying synced data:', error);
        return false;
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
