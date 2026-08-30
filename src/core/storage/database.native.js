/**
 * Database module for native platforms (iOS/Android)
 * Uses SQLite for persistent storage
 */
import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeProfileSettings, mealEntryNutrition, normalizeServings, sumNutrition } from '@core/calculations';
import { createLogger } from '@core/logger';

const logger = createLogger('DatabaseNative');

let db = null;

/**
 * Initializes the SQLite database, creates all tables and indexes, and runs migrations.
 * @returns {Promise<object>} The SQLite database instance
 */
export const initDatabase = async () => {
    if (db) return db;

    try {
        db = await SQLite.openDatabaseAsync('fitfuel.db');

        await db.execAsync(`
            PRAGMA journal_mode = WAL;

            CREATE TABLE IF NOT EXISTS user_profile (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                birthday TEXT,
                gender TEXT CHECK(gender IN ('M', 'F', 'D')),
                height REAL,
                weight REAL,
                kcal_adjustment REAL DEFAULT 0,
                gym_cost REAL DEFAULT 0,
                settings_json TEXT,
                created_at TEXT,
                updated_at TEXT
            );

            CREATE TABLE IF NOT EXISTS user_activities (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                sleep REAL DEFAULT 8,
                sit_lie REAL DEFAULT 0,
                sit REAL DEFAULT 9,
                sit_walk REAL DEFAULT 3,
                walk_stand REAL DEFAULT 2,
                stressful REAL DEFAULT 2,
                FOREIGN KEY (user_id) REFERENCES user_profile(id)
            );

            CREATE TABLE IF NOT EXISTS weight_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL UNIQUE,
                weight REAL NOT NULL,
                timestamp TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS daily_data (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL UNIQUE,
                data TEXT NOT NULL,
                updated_at TEXT
            );

            CREATE TABLE IF NOT EXISTS ingredients (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                grams_per_package REAL NOT NULL,
                grams_in_stock REAL DEFAULT 0,
                calories_per_100g REAL NOT NULL,
                protein_per_100g REAL NOT NULL,
                carbs_per_100g REAL NOT NULL,
                fat_per_100g REAL NOT NULL,
                price_per_package REAL NOT NULL,
                price_per_kg REAL,
                store_section TEXT DEFAULT 'Sonstiges',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS dishes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                servings INTEGER DEFAULT 1,
                total_calories REAL DEFAULT 0,
                total_protein REAL DEFAULT 0,
                total_carbs REAL DEFAULT 0,
                total_fat REAL DEFAULT 0,
                total_price REAL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS dish_ingredients (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                dish_id INTEGER NOT NULL,
                ingredient_id INTEGER NOT NULL,
                grams REAL NOT NULL,
                FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE,
                FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
            );

            CREATE TABLE IF NOT EXISTS meal_plans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                meal_slot TEXT NOT NULL,
                dish_id INTEGER NOT NULL,
                servings_eaten REAL DEFAULT 1,
                consumed_at TEXT,
                FOREIGN KEY (dish_id) REFERENCES dishes(id)
            );

            CREATE TABLE IF NOT EXISTS week_presets (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS week_preset_days (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                preset_id TEXT NOT NULL,
                day_index INTEGER NOT NULL,
                meal_slot TEXT NOT NULL,
                dish_id INTEGER NOT NULL,
                FOREIGN KEY (preset_id) REFERENCES week_presets(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS dynamic_slots (
                date TEXT PRIMARY KEY,
                slots_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_weight_date ON weight_history(date);
            CREATE INDEX IF NOT EXISTS idx_daily_date ON daily_data(date);
            CREATE INDEX IF NOT EXISTS idx_ingredient_name ON ingredients(name);
            CREATE INDEX IF NOT EXISTS idx_dish_name ON dishes(name);
            CREATE INDEX IF NOT EXISTS idx_dish_ingredients ON dish_ingredients(dish_id);
            CREATE INDEX IF NOT EXISTS idx_meal_plan_date ON meal_plans(date);
            CREATE INDEX IF NOT EXISTS idx_preset_days ON week_preset_days(preset_id, day_index);
        `);
        await ensureUserProfileSchema(db);
        await ensureIngredientSchema(db);
        await ensureMealPlanSchema(db);

        await migrateFromAsyncStorage();
        logger.info('SQLite database initialized successfully');
        return db;
    } catch (error) {
        logger.error('Error initializing database:', error);
        throw error;
    }
};

const ensureUserProfileSchema = async (database) => {
    const tableInfo = await database.getAllAsync('PRAGMA table_info(user_profile)');
    const hasSettingsJson = tableInfo.some((column) => column.name === 'settings_json');
    if (!hasSettingsJson) {
        await database.execAsync('ALTER TABLE user_profile ADD COLUMN settings_json TEXT;');
    }
};

const ensureIngredientSchema = async (database) => {
    const tableInfo = await database.getAllAsync('PRAGMA table_info(ingredients)');
    const hasStoreSection = tableInfo.some((column) => column.name === 'store_section');
    if (!hasStoreSection) {
        await database.execAsync("ALTER TABLE ingredients ADD COLUMN store_section TEXT DEFAULT 'Sonstiges';");
    }
};

const ensureMealPlanSchema = async (database) => {
    const tableInfo = await database.getAllAsync('PRAGMA table_info(meal_plans)');
    const columnNames = tableInfo.map((column) => column.name);

    // How many portions of the dish this entry represents. Dishes store the
    // totals for the whole recipe, so without this every planned batch-cooked
    // dish counted its full calorie content against a single meal.
    if (!columnNames.includes('servings_eaten')) {
        await database.execAsync('ALTER TABLE meal_plans ADD COLUMN servings_eaten REAL DEFAULT 1;');
    }
    // Timestamp of the check-off, or NULL while the meal is still only planned.
    if (!columnNames.includes('consumed_at')) {
        await database.execAsync('ALTER TABLE meal_plans ADD COLUMN consumed_at TEXT;');
    }
};

const parseSettingsJson = (settingsJson) => {
    if (!settingsJson) return {};
    try {
        return JSON.parse(settingsJson);
    } catch (error) {
        logger.warn('Invalid settings_json, using defaults:', error);
        return {};
    }
};

let dbInitPromise = null;

const getDatabase = async () => {
    if (db) return db;
    // Prevent multiple concurrent initializations
    if (!dbInitPromise) {
        dbInitPromise = initDatabase()
            .catch((err) => {
                db = null;
                throw err;
            })
            .finally(() => { dbInitPromise = null; });
    }
    await dbInitPromise;
    return db;
};

/**
 * Reset the cached connection so the next getDatabase() call
 * will re-open it.  Called automatically on query errors that
 * look like a stale / corrupted connection.
 */
export const resetDatabaseConnection = () => {
    db = null;
    dbInitPromise = null;
};

// Migration from AsyncStorage
const migrateFromAsyncStorage = async () => {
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
            await saveUserProfileToDB(JSON.parse(profileJson));
        }

        const weightJson = await AsyncStorage.getItem('@fit_fuel_weight_history');
        if (weightJson) {
            const weights = JSON.parse(weightJson);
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

/**
 * Migrate week presets, dynamic slots, tab order, and section names
 * from AsyncStorage to SQLite. Runs once, controlled by its own flag.
 */
const migratePresetsAndSettingsFromAsyncStorage = async () => {
    try {
        const migrationKey = '@fit_fuel_presets_migration_complete';
        const migrationDone = await AsyncStorage.getItem(migrationKey);
        if (migrationDone === 'true') return;

        logger.info('Migrating presets and settings from AsyncStorage to SQLite...');
        const database = await getDatabase();

        // Migrate week presets
        const presetsJson = await AsyncStorage.getItem('@fit_fuel_week_presets');
        if (presetsJson) {
            const presets = JSON.parse(presetsJson);
            for (const preset of presets) {
                // Check if already migrated
                const existing = await database.getFirstAsync(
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
                                [preset.id, parseInt(dayIndex), mealSlot, dishId],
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

// ==================== USER PROFILE ====================

/**
 * Saves or updates the user profile and activities in the database.
 * @param {object} profileData - The user profile data including name, birthday, gender, height, weight, activities, and settings
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveUserProfileToDB = async (profileData) => {
    try {
        const database = await getDatabase();
        const existing = await database.getFirstAsync('SELECT * FROM user_profile LIMIT 1');

        if (existing) {
            const existingActivities = await database.getFirstAsync('SELECT * FROM user_activities WHERE user_id = ?', [existing.id]);
            const mergedProfile = {
                name: profileData.name ?? existing.name,
                birthday: profileData.birthday ?? existing.birthday,
                gender: profileData.gender ?? existing.gender ?? 'M',
                height: profileData.height ?? existing.height,
                weight: profileData.weight ?? existing.weight,
                kcalAdjustment: profileData.kcalAdjustment ?? existing.kcal_adjustment ?? 0,
                gymCost: profileData.gymCost ?? existing.gym_cost ?? 0,
            };
            const mergedActivities = {
                sleep: profileData.activities?.sleep ?? existingActivities?.sleep ?? 8,
                sitLie: profileData.activities?.sitLie ?? existingActivities?.sit_lie ?? 0,
                sit: profileData.activities?.sit ?? existingActivities?.sit ?? 9,
                sitWalk: profileData.activities?.sitWalk ?? existingActivities?.sit_walk ?? 3,
                walkStand: profileData.activities?.walkStand ?? existingActivities?.walk_stand ?? 2,
                stressful: profileData.activities?.stressful ?? existingActivities?.stressful ?? 2,
            };
            const existingSettings = parseSettingsJson(existing.settings_json);
            const settings = normalizeProfileSettings(profileData.settings ?? existingSettings);

            await database.runAsync(
                `UPDATE user_profile SET name = ?, birthday = ?, gender = ?, height = ?, weight = ?,
                    kcal_adjustment = ?, gym_cost = ?, settings_json = ?, updated_at = ? WHERE id = ?`,
                [mergedProfile.name, mergedProfile.birthday, mergedProfile.gender, mergedProfile.height,
                    mergedProfile.weight, mergedProfile.kcalAdjustment, mergedProfile.gymCost,
                    JSON.stringify(settings),
                    new Date().toISOString(), existing.id],
            );
            await database.runAsync(
                `UPDATE user_activities SET sleep = ?, sit_lie = ?, sit = ?, sit_walk = ?, walk_stand = ?, stressful = ? WHERE user_id = ?`,
                [mergedActivities.sleep, mergedActivities.sitLie,
                    mergedActivities.sit, mergedActivities.sitWalk,
                    mergedActivities.walkStand, mergedActivities.stressful, existing.id],
            );
        } else {
            const mergedProfile = {
                name: profileData.name ?? null,
                birthday: profileData.birthday ?? null,
                gender: profileData.gender ?? 'M',
                height: profileData.height ?? null,
                weight: profileData.weight ?? null,
                kcalAdjustment: profileData.kcalAdjustment ?? 0,
                gymCost: profileData.gymCost ?? 0,
            };
            const mergedActivities = {
                sleep: profileData.activities?.sleep ?? 8,
                sitLie: profileData.activities?.sitLie ?? 0,
                sit: profileData.activities?.sit ?? 9,
                sitWalk: profileData.activities?.sitWalk ?? 3,
                walkStand: profileData.activities?.walkStand ?? 2,
                stressful: profileData.activities?.stressful ?? 2,
            };
            const settings = normalizeProfileSettings(profileData.settings);
            const result = await database.runAsync(
                `INSERT INTO user_profile (name, birthday, gender, height, weight, kcal_adjustment, gym_cost, settings_json, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [mergedProfile.name, mergedProfile.birthday, mergedProfile.gender, mergedProfile.height,
                    mergedProfile.weight, mergedProfile.kcalAdjustment, mergedProfile.gymCost,
                    JSON.stringify(settings),
                    profileData.createdAt || new Date().toISOString(), new Date().toISOString()],
            );
            await database.runAsync(
                `INSERT INTO user_activities (user_id, sleep, sit_lie, sit, sit_walk, walk_stand, stressful) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [result.lastInsertRowId, mergedActivities.sleep, mergedActivities.sitLie,
                    mergedActivities.sit, mergedActivities.sitWalk,
                    mergedActivities.walkStand, mergedActivities.stressful],
            );
        }
        return true;
    } catch (error) {
        logger.error('Error saving profile:', error);
        return false;
    }
};

/**
 * Loads the user profile with activities and settings from the database.
 * @returns {Promise<object|null>} The user profile object, or null if not found
 */
export const loadUserProfileFromDB = async () => {
    try {
        const database = await getDatabase();
        const profile = await database.getFirstAsync('SELECT * FROM user_profile LIMIT 1');
        if (!profile) return null;

        const activities = await database.getFirstAsync('SELECT * FROM user_activities WHERE user_id = ?', [profile.id]);
        return {
            name: profile.name, birthday: profile.birthday, gender: profile.gender,
            height: profile.height, weight: profile.weight, kcalAdjustment: profile.kcal_adjustment,
            gymCost: profile.gym_cost, createdAt: profile.created_at, updatedAt: profile.updated_at,
            settings: normalizeProfileSettings(parseSettingsJson(profile.settings_json)),
            activities: activities ? {
                sleep: activities.sleep, sitLie: activities.sit_lie, sit: activities.sit,
                sitWalk: activities.sit_walk, walkStand: activities.walk_stand, stressful: activities.stressful,
            } : null,
        };
    } catch (error) {
        logger.error('Error loading profile:', error);
        return null;
    }
};

// ==================== WEIGHT HISTORY ====================

/**
 * Saves or replaces a weight entry for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {number} weight - The weight value
 * @param {string|null} [timestamp] - ISO timestamp; defaults to now
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveWeightEntryToDB = async (date, weight, timestamp = null) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            `INSERT OR REPLACE INTO weight_history (date, weight, timestamp) VALUES (?, ?, ?)`,
            [date, weight, timestamp || new Date().toISOString()],
        );
        return true;
    } catch (error) {
        logger.error('Error saving weight:', error);
        return false;
    }
};

/**
 * Loads the entire weight history as a date-keyed object.
 * @returns {Promise<object>} Object mapping date strings to weight and timestamp
 */
export const loadWeightHistoryFromDB = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync('SELECT date, weight, timestamp FROM weight_history ORDER BY date ASC');
        const history = {};
        for (const row of rows) {
            history[row.date] = { weight: row.weight, timestamp: row.timestamp };
        }
        return history;
    } catch (error) {
        logger.error('Error loading weight history:', error);
        return {};
    }
};

/**
 * Retrieves the most recent weight entry.
 * @returns {Promise<object|null>} The latest weight entry, or null if none exists
 */
export const getLatestWeightFromDB = async () => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync('SELECT date, weight, timestamp FROM weight_history ORDER BY date DESC LIMIT 1');
        return row ? { date: row.date, weight: row.weight, timestamp: row.timestamp } : null;
    } catch (error) {
        logger.error('Error getting latest weight:', error);
        return null;
    }
};

/**
 * Retrieves weight entries within a date range.
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<Array>} Array of weight entry objects
 */
export const getWeightHistoryRange = async (startDate, endDate) => {
    try {
        const database = await getDatabase();
        return await database.getAllAsync(
            'SELECT date, weight, timestamp FROM weight_history WHERE date >= ? AND date <= ? ORDER BY date ASC',
            [startDate, endDate],
        );
    } catch (error) {
        logger.error('Error getting weight range:', error);
        return [];
    }
};

/**
 * Calculates monthly average weights for the last 12 months.
 * @returns {Promise<Array>} Array of monthly average objects in chronological order
 */
export const getMonthlyWeightAverages = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT strftime('%Y-%m', date) as month, AVG(weight) as avg_weight, COUNT(*) as entries
            FROM weight_history GROUP BY strftime('%Y-%m', date) ORDER BY month DESC LIMIT 12
        `);
        return rows.reverse();
    } catch (error) {
        logger.error('Error getting monthly averages:', error);
        return [];
    }
};

// ==================== DAILY DATA ====================

/**
 * Saves or replaces daily tracking data for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {object} data - The daily data to store
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveDailyDataToDB = async (date, data) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            `INSERT OR REPLACE INTO daily_data (date, data, updated_at) VALUES (?, ?, ?)`,
            [date, JSON.stringify(data), new Date().toISOString()],
        );
        return true;
    } catch (error) {
        logger.error('Error saving daily data:', error);
        return false;
    }
};

/**
 * Loads all daily tracking data as a date-keyed object.
 * @returns {Promise<object>} Object mapping date strings to their data
 */
export const loadAllDailyDataFromDB = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync('SELECT date, data FROM daily_data ORDER BY date ASC');
        const result = {};
        for (const row of rows) {
            result[row.date] = JSON.parse(row.data);
        }
        return result;
    } catch (error) {
        logger.error('Error loading daily data:', error);
        return {};
    }
};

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

// ==================== INGREDIENTS ====================

/**
 * Saves a new ingredient to the database.
 * @param {object} ingredient - Ingredient data
 * @returns {Promise<{success: boolean, id?: number, error?: Error}>} Result with success flag and inserted ID
 */
export const saveIngredientToDB = async (ingredient) => {
    try {
        const database = await getDatabase();
        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        const result = await database.runAsync(
            `INSERT INTO ingredients (name, grams_per_package, grams_in_stock, calories_per_100g,
                protein_per_100g, carbs_per_100g, fat_per_100g, price_per_package, price_per_kg,
                store_section, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [ingredient.name, ingredient.gramsPerPackage, ingredient.gramsInStock || 0,
                ingredient.caloriesPer100g, ingredient.proteinPer100g, ingredient.carbsPer100g,
                ingredient.fatPer100g, ingredient.pricePerPackage, pricePerKg,
                ingredient.storeSection || null,
                new Date().toISOString(), new Date().toISOString()],
        );
        return { success: true, id: result.lastInsertRowId };
    } catch (error) {
        logger.error('Error saving ingredient:', error);
        return { success: false, error };
    }
};

/**
 * Loads all ingredients from the database, ordered by store section and name.
 * @returns {Promise<Array>} Array of ingredient objects
 */
export const loadAllIngredientsFromDB = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync('SELECT * FROM ingredients ORDER BY store_section ASC, name ASC');
        return rows.map(row => ({
            id: row.id,
            name: row.name,
            gramsPerPackage: row.grams_per_package,
            gramsInStock: row.grams_in_stock,
            caloriesPer100g: row.calories_per_100g,
            proteinPer100g: row.protein_per_100g,
            carbsPer100g: row.carbs_per_100g,
            fatPer100g: row.fat_per_100g,
            pricePerPackage: row.price_per_package,
            pricePerKg: row.price_per_kg,
            storeSection: row.store_section || null,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
    } catch (error) {
        logger.error('Error loading ingredients:', error);
        return [];
    }
};

/**
 * Retrieves a single ingredient by its ID.
 * @param {number} id - The ingredient ID
 * @returns {Promise<object|null>} The ingredient object, or null if not found
 */
export const getIngredientByIdFromDB = async (id) => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync('SELECT * FROM ingredients WHERE id = ?', [id]);
        if (!row) return null;

        return {
            id: row.id,
            name: row.name,
            gramsPerPackage: row.grams_per_package,
            gramsInStock: row.grams_in_stock,
            caloriesPer100g: row.calories_per_100g,
            proteinPer100g: row.protein_per_100g,
            carbsPer100g: row.carbs_per_100g,
            fatPer100g: row.fat_per_100g,
            pricePerPackage: row.price_per_package,
            pricePerKg: row.price_per_kg,
            storeSection: row.store_section || null,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    } catch (error) {
        logger.error('Error getting ingredient:', error);
        return null;
    }
};

/**
 * Updates an existing ingredient in the database.
 * @param {number} id - The ingredient ID to update
 * @param {object} ingredient - Updated ingredient data
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateIngredientInDB = async (id, ingredient) => {
    try {
        const database = await getDatabase();
        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        await database.runAsync(
            `UPDATE ingredients SET name = ?, grams_per_package = ?, grams_in_stock = ?,
                calories_per_100g = ?, protein_per_100g = ?, carbs_per_100g = ?, fat_per_100g = ?,
                price_per_package = ?, price_per_kg = ?, store_section = ?, updated_at = ?
             WHERE id = ?`,
            [ingredient.name, ingredient.gramsPerPackage, ingredient.gramsInStock || 0,
                ingredient.caloriesPer100g, ingredient.proteinPer100g, ingredient.carbsPer100g,
                ingredient.fatPer100g, ingredient.pricePerPackage, pricePerKg,
                ingredient.storeSection || null,
                new Date().toISOString(), id],
        );
        return true;
    } catch (error) {
        logger.error('Error updating ingredient:', error);
        return false;
    }
};

/**
 * Deletes an ingredient from the database by ID.
 * @param {number} id - The ingredient ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteIngredientFromDB = async (id) => {
    try {
        const database = await getDatabase();
        await database.runAsync('DELETE FROM ingredients WHERE id = ?', [id]);
        return true;
    } catch (error) {
        logger.error('Error deleting ingredient:', error);
        return false;
    }
};

// ==================== DISHES ====================

/**
 * Saves a new dish with its ingredients to the database.
 * @param {object} dish - Dish data including name, servings, and ingredients array
 * @returns {Promise<{success: boolean, id?: number, error?: Error}>} Result with success flag and inserted ID
 */
export const saveDishToDB = async (dish) => {
    try {
        const database = await getDatabase();

        // Calculate totals based on ingredients
        let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalPrice = 0;

        for (const item of dish.ingredients) {
            const ingredient = await getIngredientByIdFromDB(item.ingredientId);
            if (ingredient) {
                const multiplier = item.grams / 100;
                totalCalories += ingredient.caloriesPer100g * multiplier;
                totalProtein += ingredient.proteinPer100g * multiplier;
                totalCarbs += ingredient.carbsPer100g * multiplier;
                totalFat += ingredient.fatPer100g * multiplier;
                totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
            }
        }

        const result = await database.runAsync(
            `INSERT INTO dishes (name, servings, total_calories, total_protein, total_carbs, total_fat, total_price, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [dish.name, dish.servings || 1, totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
                new Date().toISOString(), new Date().toISOString()],
        );

        const dishId = result.lastInsertRowId;

        // Insert dish ingredients
        for (const item of dish.ingredients) {
            await database.runAsync(
                `INSERT INTO dish_ingredients (dish_id, ingredient_id, grams) VALUES (?, ?, ?)`,
                [dishId, item.ingredientId, item.grams],
            );
        }

        return { success: true, id: dishId };
    } catch (error) {
        logger.error('Error saving dish:', error);
        return { success: false, error };
    }
};

/**
 * Loads all dishes with their ingredients from the database.
 * @returns {Promise<Array>} Array of dish objects with nested ingredients
 */
export const loadAllDishesFromDB = async () => {
    try {
        const database = await getDatabase();
        const dishes = await database.getAllAsync('SELECT * FROM dishes ORDER BY name ASC');

        // Load all dish_ingredients in one query and group by dish_id
        const allDishIngredients = await database.getAllAsync(
            `SELECT di.dish_id, di.ingredient_id, di.grams, i.name as ingredient_name
             FROM dish_ingredients di
             JOIN ingredients i ON di.ingredient_id = i.id`,
        );
        const ingredientsByDish = {};
        for (const row of allDishIngredients) {
            if (!ingredientsByDish[row.dish_id]) ingredientsByDish[row.dish_id] = [];
            ingredientsByDish[row.dish_id].push({
                ingredientId: row.ingredient_id,
                ingredientName: row.ingredient_name,
                grams: row.grams,
            });
        }

        return dishes.map(row => ({
            id: row.id,
            name: row.name,
            servings: row.servings,
            totalCalories: row.total_calories,
            totalProtein: row.total_protein,
            totalCarbs: row.total_carbs,
            totalFat: row.total_fat,
            totalPrice: row.total_price,
            ingredients: ingredientsByDish[row.id] || [],
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
    } catch (error) {
        logger.error('Error loading dishes:', error);
        return [];
    }
};

/**
 * Retrieves a single dish with its ingredients by ID.
 * @param {number} id - The dish ID
 * @returns {Promise<object|null>} The dish object with ingredients, or null if not found
 */
export const getDishByIdFromDB = async (id) => {
    try {
        const database = await getDatabase();
        const dish = await database.getFirstAsync('SELECT * FROM dishes WHERE id = ?', [id]);
        if (!dish) return null;

        // Get dish ingredients
        const ingredientRows = await database.getAllAsync(
            `SELECT di.*, i.name as ingredient_name FROM dish_ingredients di
             JOIN ingredients i ON di.ingredient_id = i.id
             WHERE di.dish_id = ?`,
            [id],
        );

        return {
            id: dish.id,
            name: dish.name,
            servings: dish.servings,
            totalCalories: dish.total_calories,
            totalProtein: dish.total_protein,
            totalCarbs: dish.total_carbs,
            totalFat: dish.total_fat,
            totalPrice: dish.total_price,
            ingredients: ingredientRows.map(r => ({
                ingredientId: r.ingredient_id,
                ingredientName: r.ingredient_name,
                grams: r.grams,
            })),
            createdAt: dish.created_at,
            updatedAt: dish.updated_at,
        };
    } catch (error) {
        logger.error('Error getting dish:', error);
        return null;
    }
};

/**
 * Updates an existing dish and its ingredients, recalculating macro totals.
 * @param {number} id - The dish ID to update
 * @param {object} dish - Updated dish data including ingredients array
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateDishInDB = async (id, dish) => {
    try {
        const database = await getDatabase();

        // Calculate totals
        let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalPrice = 0;

        for (const item of dish.ingredients) {
            const ingredient = await getIngredientByIdFromDB(item.ingredientId);
            if (ingredient) {
                const multiplier = item.grams / 100;
                totalCalories += ingredient.caloriesPer100g * multiplier;
                totalProtein += ingredient.proteinPer100g * multiplier;
                totalCarbs += ingredient.carbsPer100g * multiplier;
                totalFat += ingredient.fatPer100g * multiplier;
                totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
            }
        }

        await database.runAsync(
            `UPDATE dishes SET name = ?, servings = ?, total_calories = ?, total_protein = ?,
             total_carbs = ?, total_fat = ?, total_price = ?, updated_at = ? WHERE id = ?`,
            [dish.name, dish.servings || 1, totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
                new Date().toISOString(), id],
        );

        // Delete old ingredients and insert new ones
        await database.runAsync('DELETE FROM dish_ingredients WHERE dish_id = ?', [id]);

        for (const item of dish.ingredients) {
            await database.runAsync(
                `INSERT INTO dish_ingredients (dish_id, ingredient_id, grams) VALUES (?, ?, ?)`,
                [id, item.ingredientId, item.grams],
            );
        }

        return true;
    } catch (error) {
        logger.error('Error updating dish:', error);
        return false;
    }
};

/**
 * Deletes a dish and its ingredient associations from the database.
 * @param {number} id - The dish ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteDishFromDB = async (id) => {
    try {
        const database = await getDatabase();
        await database.runAsync('DELETE FROM dish_ingredients WHERE dish_id = ?', [id]);
        await database.runAsync('DELETE FROM dishes WHERE id = ?', [id]);
        return true;
    } catch (error) {
        logger.error('Error deleting dish:', error);
        return false;
    }
};

// ==================== MEAL PLANS ====================

/**
 * Adds a dish to a meal slot for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {string} mealSlot - The meal slot identifier
 * @param {number} dishId - The dish ID to assign
 * @param {number} [servingsEaten] - Portions of that dish this entry represents
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveMealPlanItemToDB = async (date, mealSlot, dishId, servingsEaten = 1) => {
    try {
        const database = await getDatabase();
        // Use INSERT without REPLACE to allow multiple dishes per slot
        await database.runAsync(
            `INSERT INTO meal_plans (date, meal_slot, dish_id, servings_eaten) VALUES (?, ?, ?, ?)`,
            [date, mealSlot, dishId, normalizeServings(servingsEaten)],
        );
        return true;
    } catch (error) {
        logger.error('Error saving meal plan item:', error);
        return false;
    }
};

/**
 * Loads the meal plan for a specific date, grouped by meal slot.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @returns {Promise<object>} Object mapping meal slots to arrays of dish entries
 */
export const getMealPlanForDateFromDB = async (date) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id,
                   mp.servings_eaten, mp.consumed_at, d.name as dish_name,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat, 
                   d.total_price, d.servings
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date = ?
        `, [date]);

        // Group dishes by slot into arrays
        const mealPlan = {};
        for (const row of rows) {
            if (!mealPlan[row.meal_slot]) {
                mealPlan[row.meal_slot] = [];
            }
            // Nutrition is reported for the portions this entry represents,
            // never for the whole recipe.
            const nutrition = mealEntryNutrition(row, row.servings_eaten);
            mealPlan[row.meal_slot].push({
                entryId: row.id.toString(), // Use row id as unique entry identifier
                dishId: row.dish_id,
                dishName: row.dish_name,
                ...nutrition,
                servings: row.servings,
                servingsEaten: normalizeServings(row.servings_eaten),
                consumedAt: row.consumed_at || null,
            });
        }
        return mealPlan;
    } catch (error) {
        logger.error('Error loading meal plan:', error);
        return {};
    }
};

/**
 * Loads meal plans for a date range, grouped by date and meal slot.
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<object>} Nested object mapping dates to slots to dish arrays
 */
export const getMealPlanForWeekFromDB = async (startDate, endDate) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id,
                   mp.servings_eaten, mp.consumed_at, d.name as dish_name,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat,
                   d.total_price, d.servings
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date >= ? AND mp.date <= ?
            ORDER BY mp.date
        `, [startDate, endDate]);

        // Group dishes by date and slot into arrays
        const weekPlan = {};
        for (const row of rows) {
            if (!weekPlan[row.date]) {
                weekPlan[row.date] = {};
            }
            if (!weekPlan[row.date][row.meal_slot]) {
                weekPlan[row.date][row.meal_slot] = [];
            }
            const weekNutrition = mealEntryNutrition(row, row.servings_eaten);
            weekPlan[row.date][row.meal_slot].push({
                entryId: row.id.toString(),
                dishId: row.dish_id,
                dishName: row.dish_name,
                servingsEaten: normalizeServings(row.servings_eaten),
                consumedAt: row.consumed_at || null,
                ...weekNutrition,
            });
        }
        return weekPlan;
    } catch (error) {
        logger.error('Error loading week meal plan:', error);
        return {};
    }
};

/**
 * Deletes a meal plan entry by specific entry ID or all entries for a date/slot.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {string} mealSlot - The meal slot identifier
 * @param {string|null} [entryId] - Specific entry row ID to delete; if null, deletes entire slot
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteMealPlanItemFromDB = async (date, mealSlot, entryId = null) => {
    try {
        const database = await getDatabase();
        if (entryId !== null) {
            // Delete specific entry by its unique row id
            await database.runAsync(
                'DELETE FROM meal_plans WHERE id = ?',
                [parseInt(entryId)],
            );
        } else {
            // Delete entire slot (backward compatibility)
            await database.runAsync(
                'DELETE FROM meal_plans WHERE date = ? AND meal_slot = ?',
                [date, mealSlot],
            );
        }
        return true;
    } catch (error) {
        logger.error('Error deleting meal plan item:', error);
        return false;
    }
};

/**
 * Marks a planned meal entry as eaten, or clears the mark if it was already set.
 * @param {string} entryId - The meal_plans row id
 * @returns {Promise<string|null|false>} New consumed_at timestamp, null if cleared, false on error
 */
export const toggleMealConsumedInDB = async (entryId) => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync(
            'SELECT consumed_at FROM meal_plans WHERE id = ?',
            [entryId],
        );
        if (!row) return false;

        // Toggle: an entry that carries a timestamp goes back to merely planned.
        const nextValue = row.consumed_at ? null : new Date().toISOString();
        await database.runAsync(
            'UPDATE meal_plans SET consumed_at = ? WHERE id = ?',
            [nextValue, entryId],
        );
        return nextValue;
    } catch (error) {
        logger.error('Error toggling meal consumption:', error);
        return false;
    }
};

/**
 * Sets how many portions of its dish a planned meal entry represents.
 * @param {string} entryId - The meal_plans row id
 * @param {number} servingsEaten - Portions eaten; may be fractional
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateMealServingsInDB = async (entryId, servingsEaten) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            'UPDATE meal_plans SET servings_eaten = ? WHERE id = ?',
            [normalizeServings(servingsEaten), entryId],
        );
        return true;
    } catch (error) {
        logger.error('Error updating meal servings:', error);
        return false;
    }
};

/**
 * Totals a day's planned and actually-eaten nutrition.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @returns {Promise<object>} Planned and consumed totals plus the day's entries
 */
export const getDayNutritionFromDB = async (date) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT mp.id, mp.meal_slot, mp.servings_eaten, mp.consumed_at,
                   d.name as dish_name, d.servings,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat, d.total_price
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date = ?
            ORDER BY mp.id
        `, [date]);

        const entries = rows.map((row) => ({
            entryId: row.id.toString(),
            mealSlot: row.meal_slot,
            dishName: row.dish_name,
            servingsEaten: normalizeServings(row.servings_eaten),
            consumedAt: row.consumed_at || null,
            ...mealEntryNutrition(row, row.servings_eaten),
        }));

        return {
            date,
            entries,
            planned: sumNutrition(entries),
            consumed: sumNutrition(entries.filter((entry) => entry.consumedAt)),
        };
    } catch (error) {
        logger.error('Error loading day nutrition:', error);
        return { date, entries: [], planned: sumNutrition([]), consumed: sumNutrition([]) };
    }
};

// ==================== WEEK PRESETS ====================

/**
 * Saves a new week preset with its day/slot/dish assignments.
 * @param {object} preset - Preset data with name and days object
 * @returns {Promise<{success: boolean, id?: string, error?: Error}>} Result with success flag and generated ID
 */
export const saveWeekPresetToDB = async (preset) => {
    try {
        const database = await getDatabase();
        const id = Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9);
        const createdAt = new Date().toISOString();

        await database.runAsync(
            'INSERT INTO week_presets (id, name, created_at) VALUES (?, ?, ?)',
            [id, preset.name, createdAt],
        );

        // Insert all day/slot/dish entries
        for (const [dayIndex, slots] of Object.entries(preset.days || {})) {
            for (const [mealSlot, dishIds] of Object.entries(slots)) {
                const ids = Array.isArray(dishIds) ? dishIds : [dishIds];
                for (const dishId of ids) {
                    await database.runAsync(
                        'INSERT INTO week_preset_days (preset_id, day_index, meal_slot, dish_id) VALUES (?, ?, ?, ?)',
                        [id, parseInt(dayIndex), mealSlot, dishId],
                    );
                }
            }
        }

        return { success: true, id };
    } catch (error) {
        logger.error('Error saving week preset:', error);
        return { success: false, error };
    }
};

/**
 * Loads all week presets with their day/slot/dish assignments.
 * @returns {Promise<Array>} Array of preset objects
 */
export const loadAllWeekPresetsFromDB = async () => {
    try {
        const database = await getDatabase();
        const presets = await database.getAllAsync('SELECT * FROM week_presets ORDER BY created_at DESC');
        const allDays = await database.getAllAsync('SELECT * FROM week_preset_days ORDER BY preset_id, day_index, meal_slot');

        // Group days by preset_id
        const daysByPreset = {};
        for (const row of allDays) {
            if (!daysByPreset[row.preset_id]) daysByPreset[row.preset_id] = {};
            const dayKey = String(row.day_index);
            if (!daysByPreset[row.preset_id][dayKey]) daysByPreset[row.preset_id][dayKey] = {};
            if (!daysByPreset[row.preset_id][dayKey][row.meal_slot]) {
                daysByPreset[row.preset_id][dayKey][row.meal_slot] = [];
            }
            daysByPreset[row.preset_id][dayKey][row.meal_slot].push(row.dish_id);
        }

        return presets.map(p => ({
            id: p.id,
            name: p.name,
            createdAt: p.created_at,
            days: daysByPreset[p.id] || {},
        }));
    } catch (error) {
        logger.error('Error loading week presets:', error);
        return [];
    }
};

/**
 * Deletes a week preset and its associated day entries.
 * @param {string} id - The preset ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteWeekPresetFromDB = async (id) => {
    try {
        const database = await getDatabase();
        await database.runAsync('DELETE FROM week_preset_days WHERE preset_id = ?', [id]);
        await database.runAsync('DELETE FROM week_presets WHERE id = ?', [id]);
        return true;
    } catch (error) {
        logger.error('Error deleting week preset:', error);
        return false;
    }
};

/**
 * Extracts meal plan data for a list of dates, indexed by day position.
 * @param {Array<string>} dates - Array of date strings representing the week
 * @returns {Promise<object>} Object mapping day index strings to slot/dish data
 */
export const getWeekMealDataFromDB = async (dates) => {
    try {
        const database = await getDatabase();
        const result = {};
        for (let dayIndex = 0; dayIndex < dates.length; dayIndex++) {
            const dateStr = dates[dayIndex];
            const rows = await database.getAllAsync(
                'SELECT meal_slot, dish_id FROM meal_plans WHERE date = ?',
                [dateStr],
            );
            if (rows.length > 0) {
                const slots = {};
                for (const row of rows) {
                    if (!slots[row.meal_slot]) slots[row.meal_slot] = [];
                    slots[row.meal_slot].push(row.dish_id);
                }
                result[String(dayIndex)] = slots;
            }
        }
        return result;
    } catch (error) {
        logger.error('Error extracting week meal data:', error);
        return {};
    }
};

// ==================== SHOPPING CART HELPERS ====================

/**
 * Get raw meal plan dish IDs for a date range (no dish join).
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<Array<number>>} Array of dish ID values
 */
export const getRawMealPlansForRangeFromDB = async (startDate, endDate) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(
            'SELECT dish_id FROM meal_plans WHERE date >= ? AND date <= ?',
            [startDate, endDate],
        );
        return rows.map(row => row.dish_id).filter(id => id != null);
    } catch (error) {
        logger.error('Error getting raw meal plans for range:', error);
        // Retry once with a fresh connection (handles stale NativeStatement handles)
        try {
            resetDatabaseConnection();
            const database = await getDatabase();
            const rows = await database.getAllAsync(
                'SELECT dish_id FROM meal_plans WHERE date >= ? AND date <= ?',
                [startDate, endDate],
            );
            return rows.map(row => row.dish_id).filter(id => id != null);
        } catch (retryError) {
            logger.error('Retry also failed for getRawMealPlansForRange:', retryError);
            return [];
        }
    }
};

/**
 * Bulk-updates gramsInStock for multiple ingredients.
 * @param {Array<{id: number, gramsInStock: number}>} updates - Array of ingredient stock updates
 * @returns {Promise<boolean>} True if all updates succeeded, false on error
 */
export const bulkUpdateIngredientStockInDB = async (updates) => {
    try {
        const database = await getDatabase();
        for (const { id, gramsInStock } of updates) {
            await database.runAsync(
                'UPDATE ingredients SET grams_in_stock = ?, updated_at = ? WHERE id = ?',
                [gramsInStock, new Date().toISOString(), id],
            );
        }
        return true;
    } catch (error) {
        logger.error('Error bulk updating ingredient stock:', error);
        return false;
    }
};

// ==================== DYNAMIC SLOTS ====================

/**
 * Saves or replaces the dynamic meal slots configuration for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {Array} slots - Array of dynamic slot definitions
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveDynamicSlotsToDB = async (date, slots) => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            'INSERT OR REPLACE INTO dynamic_slots (date, slots_json) VALUES (?, ?)',
            [date, JSON.stringify(slots)],
        );
        return true;
    } catch (error) {
        logger.error('Error saving dynamic slots:', error);
        return false;
    }
};

/**
 * Loads the dynamic meal slots configuration for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @returns {Promise<Array>} Array of dynamic slot definitions, or empty array if none
 */
export const loadDynamicSlotsFromDB = async (date) => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync(
            'SELECT slots_json FROM dynamic_slots WHERE date = ?',
            [date],
        );
        return row ? JSON.parse(row.slots_json) : [];
    } catch (error) {
        logger.error('Error loading dynamic slots:', error);
        return [];
    }
};

// ==================== APP SETTINGS ====================

/**
 * Saves or replaces an application setting by key.
 * @param {string} key - The setting key
 * @param {*} value - The setting value (serialized as JSON)
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveAppSettingToDB = async (key, value) => {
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
 * @param {string} key - The setting key to retrieve
 * @returns {Promise<*>} The parsed setting value, or null if not found
 */
export const loadAppSettingFromDB = async (key) => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync(
            'SELECT value FROM app_settings WHERE key = ?',
            [key],
        );
        return row ? JSON.parse(row.value) : null;
    } catch (error) {
        logger.error('Error loading app setting:', error);
        return null;
    }
};
