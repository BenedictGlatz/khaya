import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import type { BackupContents, BackupRow, DatabaseStats } from '../types';

const logger = createLogger('DB:maintenance');

// ==================== UTILITY ====================

// Every table holding user data, children before the tables they point to,
// so no foreign key is ever left dangling while the rows go.
const USER_DATA_TABLES = [
    'meal_plans',
    'dish_ingredients',
    'dishes',
    'ingredients',
    'week_preset_days',
    'week_presets',
    'dynamic_slots',
    'app_settings',
    'daily_data',
    'weight_history',
    'user_activities',
    'user_profile',
] as const;

/**
 * Deletes every row of user data: profile, weights, ingredients, dishes, meal
 * plans, presets, snack slots and stored app settings. The tables stay. The
 * flags that the AsyncStorage-era data was imported stay set, so that old data
 * is not imported again on the next start. Theme and language are device
 * preferences kept outside the database, and stay too.
 * @returns True if cleared successfully, false on error
 */
export const clearAllDataFromDB = async (): Promise<boolean> => {
    try {
        const database = await getDatabase();
        // One transaction: either everything goes, or nothing does.
        await database.withTransactionAsync(async () => {
            for (const table of USER_DATA_TABLES) {
                await database.execAsync(`DELETE FROM ${table};`);
            }
        });
        return true;
    } catch (error) {
        logger.error('Error clearing data:', error);
        return false;
    }
};

/**
 * Reads every row of every user-data table, ids included, for a backup.
 * Reading through SQLite sees the rows still in the WAL file too, so no
 * checkpoint is needed.
 * @returns The tables and their rows, or null on error
 */
export const exportAllDataFromDB = async (): Promise<BackupContents | null> => {
    try {
        const database = await getDatabase();
        const tables: Record<string, BackupRow[]> = {};
        for (const table of USER_DATA_TABLES) {
            tables[table] = await database.getAllAsync<BackupRow>(`SELECT * FROM ${table}`);
        }
        return { platform: 'native', tables };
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
