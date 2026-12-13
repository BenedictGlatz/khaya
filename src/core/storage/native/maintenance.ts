import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DatabaseStats } from '../types';

const logger = createLogger('DB:maintenance');

// ==================== UTILITY ====================

/**
 * Deletes all user data from the database and resets migration flag.
 * @returns True if cleared successfully, false on error
 */
export const clearAllDataFromDB = async (): Promise<boolean> => {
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
 * @returns Stats object, or null on error
 */
export const getDatabaseStats = async (): Promise<DatabaseStats | null> => {
    try {
        const database = await getDatabase();
        const count = async (table: string): Promise<number> =>
            (await database.getFirstAsync<{ count: number }>(`SELECT COUNT(*) as count FROM ${table}`))?.count ?? 0;
        return {
            weightEntries: await count('weight_history'), dailyEntries: await count('daily_data'),
            hasProfile: (await count('user_profile')) > 0, ingredientsCount: await count('ingredients'),
            platform: 'native (SQLite)',
        };
    } catch (error) {
        logger.error('Error getting stats:', error);
        return null;
    }
};
