import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import type { BackupContents, BackupRow, DataEntryChanges, DataReset, DatabaseStats } from '../types';

const logger = createLogger('DB:maintenance');

// ==================== UTILITY ====================

// Every table holding user data, children before the tables they point to,
// so no foreign key is ever left dangling while the rows go.
const USER_DATA_TABLES = [
    'meal_plan_tuning',
    'meal_plans',
    'dish_ingredients',
    'dishes',
    'ingredients',
    'week_preset_days',
    'week_presets',
    'dynamic_slots',
    'app_settings',
    'daily_data',
    'day_targets',
    'weight_history',
    'weight_deletions',
    'user_activities',
    'user_profile',
    'training_splits',
    'exercises',
    'workouts',
    'tree_plantings',
    'tree_waterings',
    'tree_points',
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

// The tables each reset empties, children before the tables they point to.
// A reset takes along what is built on its part (see DataReset).
const PLANNER_TABLES = ['meal_plan_tuning', 'meal_plans', 'dynamic_slots'];
const DISH_TABLES = [...PLANNER_TABLES, 'week_preset_days', 'week_presets', 'dish_ingredients', 'dishes'];
// The app setting holding the store section names.
const SECTION_NAMES_SETTING = 'section_names';
const RESET_TABLES: Record<DataReset, readonly string[]> = {
    planner: PLANNER_TABLES,
    dishes: DISH_TABLES,
    ingredients: [...DISH_TABLES, 'ingredients'],
};

/**
 * Deletes one part of the data and what is built on it, in one transaction.
 * @param part - Which part to reset
 * @returns True if reset, false on error
 */
export const resetDataInDB = async (part: DataReset): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.withTransactionAsync(async () => {
            for (const table of RESET_TABLES[part]) {
                await database.execAsync(`DELETE FROM ${table};`);
            }
            // Store sections only sort ingredients, so they go with them (#237).
            if (part === 'ingredients') {
                await database.runAsync('DELETE FROM app_settings WHERE key = ?', [SECTION_NAMES_SETTING]);
            }
        });
        return true;
    } catch (error) {
        logger.error('Error resetting data:', error);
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

// Parents before the tables that point at them: the delete order, reversed.
const INSERT_ORDER = [...USER_DATA_TABLES].reverse();

// SQLite takes text, numbers and null; anything else in a hand-edited file becomes null.
const toSqlValue = (value: unknown): string | number | null => {
    if (typeof value === 'string' || typeof value === 'number') return value;
    if (typeof value === 'boolean') return value ? 1 : 0;
    return null;
};

/**
 * Replaces all user data with a backup's: every table is emptied and refilled
 * with the backup's rows, ids included, in one transaction, so a failure
 * leaves the old data in place.
 * Only columns the table has today are written. That keeps names from a
 * hand-edited file out of the SQL, and lets a backup from an older schema
 * restore, its missing columns taking their defaults.
 * @param contents - The backup's data; it must come from iOS or Android
 * @returns True if restored, false for a web backup or on error
 */
export const importAllDataToDB = async (contents: BackupContents): Promise<boolean> => {
    if (contents.platform !== 'native') return false;
    try {
        const database = await getDatabase();
        await database.withTransactionAsync(async () => {
            for (const table of USER_DATA_TABLES) {
                await database.execAsync(`DELETE FROM ${table};`);
            }
            for (const table of INSERT_ORDER) {
                const rows = contents.tables[table] ?? [];
                if (rows.length === 0) continue;
                const tableColumns = await database.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
                for (const row of rows) {
                    const columns = tableColumns.map(column => column.name).filter(name => name in row);
                    if (columns.length === 0) continue;
                    const placeholders = columns.map(() => '?').join(', ');
                    await database.runAsync(
                        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`,
                        columns.map(name => toSqlValue(row[name])),
                    );
                }
            }
        });
        return true;
    } catch (error) {
        logger.error('Error importing data:', error);
        return false;
    }
};

/**
 * The cloud sync's changes do not apply here: the native app keeps its data in
 * SQLite tables, not key-value entries, and stays local-only until it has a
 * sign-in of its own (ADR 0016).
 * @param _changes - Ignored
 * @returns Always false: nothing was written
 */
export const applyDataEntriesToDB = async (_changes: DataEntryChanges): Promise<boolean> => false;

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
