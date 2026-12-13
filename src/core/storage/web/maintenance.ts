import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';
import type { DatabaseStats } from '../types';

const logger = createLogger('WebDB:maintenance');

// ==================== UTILITY ====================

/**
 * Deletes all user data from AsyncStorage.
 * @returns True if cleared successfully, false on error
 */
export const clearAllDataFromDB = async (): Promise<boolean> => {
    try {
        await AsyncStorage.multiRemove([
            STORAGE_KEYS.USER_PROFILE,
            STORAGE_KEYS.WEIGHT_HISTORY,
            STORAGE_KEYS.DAILY_DATA,
        ]);
        return true;
    } catch (error) {
        logger.error('Error clearing data:', error);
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
