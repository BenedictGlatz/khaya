/**
 * One-time import of data written before the app moved to SQLite (v0.15.0).
 *
 * This module imports the profile and weight writers, which in turn import
 * getDatabase() from connection.js, which imports this file — a cycle. It is
 * safe because every reference is inside an async function body: by the time
 * initDatabase() actually runs, all three modules have finished evaluating.
 * Do not move any of these calls to module top level.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { getDatabase } from './connection';
import { saveUserProfileToDB } from './profile';
import { saveWeightEntryToDB } from './weight';
import type { UserProfileInput, WeekPresetInput, WeightHistory } from '../types';

const logger = createLogger('DB:legacyMigration');

/**
 * Migrate week presets, dynamic slots, tab order, and section names
 * from AsyncStorage to SQLite. Runs once, controlled by its own flag.
 */
export const migratePresetsAndSettingsFromAsyncStorage = async (): Promise<void> => {
    try {
        const migrationKey = '@fit_fuel_presets_migration_complete';
        const migrationDone = await AsyncStorage.getItem(migrationKey);
        if (migrationDone === 'true') return;

        logger.info('Migrating presets and settings from AsyncStorage to SQLite...');
        const database = await getDatabase();

        // Migrate week presets
        const presetsJson = await AsyncStorage.getItem('@fit_fuel_week_presets');
        if (presetsJson) {
            const presets = JSON.parse(presetsJson) as Array<WeekPresetInput & { id: string; createdAt?: string }>;
            for (const preset of presets) {
                // Check if already migrated
                const existing = await database.getFirstAsync<{ id: string }>(
                    'SELECT id FROM week_presets WHERE id = ?', [preset.id],
                );
                if (existing) continue;

                await database.runAsync(
                    'INSERT INTO week_presets (id, name, created_at) VALUES (?, ?, ?)',
                    [preset.id, preset.name, preset.createdAt || new Date().toISOString()],
                );
                for (const [dayIndex, slots] of Object.entries(preset.days || {})) {
                    for (const [mealSlot, dishIds] of Object.entries(slots)) {
                        const ids = Array.isArray(dishIds) ? dishIds : [dishIds];
                        for (const dishId of ids) {
                            await database.runAsync(
                                'INSERT INTO week_preset_days (preset_id, day_index, meal_slot, dish_id) VALUES (?, ?, ?, ?)',
                                [preset.id, parseInt(dayIndex, 10), mealSlot, dishId],
                            );
                        }
                    }
                }
            }
        }

        // Migrate tab order
        const tabOrderJson = await AsyncStorage.getItem('@fit_fuel_tab_order');
        if (tabOrderJson) {
            await database.runAsync(
                'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
                ['tab_order', tabOrderJson],
            );
        }

        // Migrate section names
        const sectionNamesJson = await AsyncStorage.getItem('@fit_fuel_section_names');
        if (sectionNamesJson) {
            await database.runAsync(
                'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
                ['section_names', sectionNamesJson],
            );
        }

        // Migrate dynamic slots (keys are @dynamic_slots_YYYY-MM-DD)
        const allKeys = await AsyncStorage.getAllKeys();
        const dynamicSlotKeys = allKeys.filter(k => k.startsWith('@dynamic_slots_'));
        for (const key of dynamicSlotKeys) {
            const date = key.replace('@dynamic_slots_', '');
            const slotsJson = await AsyncStorage.getItem(key);
            if (slotsJson) {
                await database.runAsync(
                    'INSERT OR REPLACE INTO dynamic_slots (date, slots_json) VALUES (?, ?)',
                    [date, slotsJson],
                );
            }
        }

        await AsyncStorage.setItem(migrationKey, 'true');
        logger.info('Presets and settings migration complete');
    } catch (error) {
        logger.error('Presets/settings migration error:', error);
    }
};


/**
 * Import the profile and weight history written by the pre-SQLite versions,
 * once, then record that it has happened.
 * @returns Resolves when the import has run or been skipped
 */
export const migrateFromAsyncStorage = async (): Promise<void> => {
    try {
        const migrationKey = '@fit_fuel_migration_complete';
        const migrationDone = await AsyncStorage.getItem(migrationKey);
        if (migrationDone === 'true') {
            // Run v2 migration for presets/settings even if base migration was done
            await migratePresetsAndSettingsFromAsyncStorage();
            return;
        }

        logger.info('Migrating from AsyncStorage...');

        const profileJson = await AsyncStorage.getItem('@fit_fuel_user_profile');
        if (profileJson) {
            await saveUserProfileToDB(JSON.parse(profileJson) as UserProfileInput);
        }

        const weightJson = await AsyncStorage.getItem('@fit_fuel_weight_history');
        if (weightJson) {
            const weights = JSON.parse(weightJson) as WeightHistory;
            for (const [date, data] of Object.entries(weights)) {
                await saveWeightEntryToDB(date, data.weight, data.timestamp);
            }
        }

        await AsyncStorage.setItem(migrationKey, 'true');
        await migratePresetsAndSettingsFromAsyncStorage();
        logger.info('Migration complete');
    } catch (error) {
        logger.error('Migration error:', error);
    }
};
