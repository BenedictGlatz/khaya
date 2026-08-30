import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import AsyncStorage from '@react-native-async-storage/async-storage';

const logger = createLogger('DB:maintenance');

// ==================== UTILITY ====================

/**
 * Deletes all user data from the database and resets migration flag.
 * @returns {Promise<boolean>} True if cleared successfully, false on error
 */
export const clearAllDataFromDB = async () => {
    try {
        const database = await getDatabase();
        await database.execAsync(`
            DELETE FROM user_activities; DELETE FROM user_profile;
            DELETE FROM weight_history; DELETE FROM daily_data;
        `);
        await AsyncStorage.removeItem('@fit_fuel_migration_complete');
        return true;
    } catch (error) {
        logger.error('Error clearing data:', error);
        return false;
    }
};

/**
 * Retrieves database statistics including entry counts and profile status.
 * @returns {Promise<object|null>} Stats object, or null on error
 */
export const getDatabaseStats = async () => {
    try {
        const database = await getDatabase();
        const weightCount = await database.getFirstAsync('SELECT COUNT(*) as count FROM weight_history');
        const dailyCount = await database.getFirstAsync('SELECT COUNT(*) as count FROM daily_data');
        const hasProfile = await database.getFirstAsync('SELECT COUNT(*) as count FROM user_profile');
        const ingredientsCount = await database.getFirstAsync('SELECT COUNT(*) as count FROM ingredients');
        return {
            weightEntries: weightCount.count, dailyEntries: dailyCount.count,
            hasProfile: hasProfile.count > 0, ingredientsCount: ingredientsCount.count,
            platform: 'native (SQLite)',
        };
    } catch (error) {
        logger.error('Error getting stats:', error);
        return null;
    }
};
