/**
 * Database module for native platforms (iOS/Android)
 * Uses SQLite for persistent storage
 */
import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeProfileSettings } from './calculations';
import { createLogger } from './logger';

const logger = createLogger('DatabaseNative');

let db = null;

// Initialize SQLite database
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
                FOREIGN KEY (dish_id) REFERENCES dishes(id)
            );

            CREATE INDEX IF NOT EXISTS idx_weight_date ON weight_history(date);
            CREATE INDEX IF NOT EXISTS idx_daily_date ON daily_data(date);
            CREATE INDEX IF NOT EXISTS idx_ingredient_name ON ingredients(name);
            CREATE INDEX IF NOT EXISTS idx_dish_name ON dishes(name);
            CREATE INDEX IF NOT EXISTS idx_dish_ingredients ON dish_ingredients(dish_id);
            CREATE INDEX IF NOT EXISTS idx_meal_plan_date ON meal_plans(date);
        `);
        await ensureUserProfileSchema(db);
        await ensureIngredientSchema(db);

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
        if (migrationDone === 'true') return;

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
        logger.info('Migration complete');
    } catch (error) {
        logger.error('Migration error:', error);
    }
};

// ==================== USER PROFILE ====================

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

export const saveMealPlanItemToDB = async (date, mealSlot, dishId) => {
    try {
        const database = await getDatabase();
        // Use INSERT without REPLACE to allow multiple dishes per slot
        await database.runAsync(
            `INSERT INTO meal_plans (date, meal_slot, dish_id) VALUES (?, ?, ?)`,
            [date, mealSlot, dishId],
        );
        return true;
    } catch (error) {
        logger.error('Error saving meal plan item:', error);
        return false;
    }
};

export const getMealPlanForDateFromDB = async (date) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id, d.name as dish_name, 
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
            mealPlan[row.meal_slot].push({
                entryId: row.id.toString(), // Use row id as unique entry identifier
                dishId: row.dish_id,
                dishName: row.dish_name,
                calories: row.total_calories,
                protein: row.total_protein,
                carbs: row.total_carbs,
                fat: row.total_fat,
                price: row.total_price,
                servings: row.servings,
            });
        }
        return mealPlan;
    } catch (error) {
        logger.error('Error loading meal plan:', error);
        return {};
    }
};

export const getMealPlanForWeekFromDB = async (startDate, endDate) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id, d.name as dish_name, 
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat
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
            weekPlan[row.date][row.meal_slot].push({
                entryId: row.id.toString(),
                dishId: row.dish_id,
                dishName: row.dish_name,
                calories: row.total_calories,
                protein: row.total_protein,
                carbs: row.total_carbs,
                fat: row.total_fat,
            });
        }
        return weekPlan;
    } catch (error) {
        logger.error('Error loading week meal plan:', error);
        return {};
    }
};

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

// ==================== WEEK PRESETS ====================
// Presets use AsyncStorage (simple JSON) on all platforms, including native.

const WEEK_PRESETS_KEY = '@fit_fuel_week_presets';

export const saveWeekPresetToDB = async (preset) => {
    try {
        const json = await AsyncStorage.getItem(WEEK_PRESETS_KEY);
        const presets = json ? JSON.parse(json) : [];
        const newPreset = {
            id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
            name: preset.name,
            days: preset.days,
            createdAt: new Date().toISOString(),
        };
        presets.push(newPreset);
        await AsyncStorage.setItem(WEEK_PRESETS_KEY, JSON.stringify(presets));
        return { success: true, id: newPreset.id };
    } catch (error) {
        logger.error('Error saving week preset:', error);
        return { success: false, error };
    }
};

export const loadAllWeekPresetsFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(WEEK_PRESETS_KEY);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading week presets:', error);
        return [];
    }
};

export const deleteWeekPresetFromDB = async (id) => {
    try {
        const json = await AsyncStorage.getItem(WEEK_PRESETS_KEY);
        if (!json) return true;
        const presets = JSON.parse(json);
        const filtered = presets.filter(p => p.id !== id);
        await AsyncStorage.setItem(WEEK_PRESETS_KEY, JSON.stringify(filtered));
        return true;
    } catch (error) {
        logger.error('Error deleting week preset:', error);
        return false;
    }
};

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
 * Returns an array of dishId values for all slots across the range.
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
 * Bulk-update gramsInStock for multiple ingredients.
 * @param {Array<{id: number, gramsInStock: number}>} updates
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
