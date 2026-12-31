/**
 * SQLite connection, schema and migrations for iOS and Android.
 *
 * Owns the single database handle and everything that must happen before any
 * query runs: the CREATE TABLE block, the ensure*Schema column migrations, and
 * the one-time import of data left behind by the AsyncStorage era. The query
 * modules beside this file import getDatabase() from here and nothing else.
 */
import * as SQLite from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { RawProfileSettings } from '@core/calculations';
import { createLogger } from '@core/logger';
// Imported for its side-effect-free helper only; see legacyMigration.js for why
// this import cycle is safe.
import { migrateFromAsyncStorage } from './legacyMigration';
import { TREE_TABLES } from './treeTables';

const logger = createLogger('DatabaseNative');

let db: SQLiteDatabase | null = null;

// The columns of meal_plans. dish_id is empty for a one-off meal, which keeps
// its name and the nutrition of one portion in the one_off_* columns (ADR 0019).
// eaten_json is what an eaten meal's dish was when it was ticked off (ADR 0055).
const MEAL_PLANS_COLUMNS = `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    meal_slot TEXT NOT NULL,
    dish_id INTEGER,
    servings_eaten REAL DEFAULT 1,
    consumed_at TEXT,
    one_off_name TEXT,
    one_off_calories REAL,
    one_off_protein REAL,
    one_off_carbs REAL,
    one_off_fat REAL,
    one_off_sugar_fibre_json TEXT,
    eaten_json TEXT,
    freshly_cooked INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (dish_id) REFERENCES dishes(id)
`;

// The columns of week_preset_days. meal_json holds a meal's details when it is
// more than one plain portion of a dish (portions, tuning, or a one-off meal
// with no dish_id), as the preset keeps it (ADR 0019).
const PRESET_DAYS_COLUMNS = `
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    preset_id TEXT NOT NULL,
    day_index INTEGER NOT NULL,
    meal_slot TEXT NOT NULL,
    dish_id INTEGER,
    meal_json TEXT,
    FOREIGN KEY (preset_id) REFERENCES week_presets(id) ON DELETE CASCADE
`;

/**
 * Initializes the SQLite database, creates all tables and indexes, and runs migrations.
 * @returns The SQLite database instance
 */
export const initDatabase = async (): Promise<SQLiteDatabase> => {
    if (db) return db;

    try {
        const database = await SQLite.openDatabaseAsync('fitfuel.db');
        db = database;

        await database.execAsync(`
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
                timestamp TEXT NOT NULL,
                source TEXT,
                body_fat REAL,
                body_fat_source TEXT
            );

            CREATE TABLE IF NOT EXISTS weight_deletions (
                date TEXT PRIMARY KEY,
                deleted_at TEXT NOT NULL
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
                micronutrients_json TEXT,
                sugar_fibre_json TEXT,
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
                image TEXT,
                meal_kind TEXT,
                pending_image TEXT,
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

            CREATE TABLE IF NOT EXISTS meal_plans (${MEAL_PLANS_COLUMNS});

            CREATE TABLE IF NOT EXISTS meal_plan_tuning (
                meal_plan_id INTEGER NOT NULL,
                ingredient_id INTEGER NOT NULL,
                grams REAL NOT NULL,
                PRIMARY KEY (meal_plan_id, ingredient_id),
                FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS week_presets (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS week_preset_days (${PRESET_DAYS_COLUMNS});

            CREATE TABLE IF NOT EXISTS dynamic_slots (
                date TEXT PRIMARY KEY,
                slots_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS day_targets (
                date TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS training_splits (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS exercises (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS workouts (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL
            );

            ${TREE_TABLES}

            CREATE INDEX IF NOT EXISTS idx_weight_date ON weight_history(date);
            CREATE INDEX IF NOT EXISTS idx_daily_date ON daily_data(date);
            CREATE INDEX IF NOT EXISTS idx_ingredient_name ON ingredients(name);
            CREATE INDEX IF NOT EXISTS idx_dish_name ON dishes(name);
            CREATE INDEX IF NOT EXISTS idx_dish_ingredients ON dish_ingredients(dish_id);
            CREATE INDEX IF NOT EXISTS idx_meal_plan_date ON meal_plans(date);
            CREATE INDEX IF NOT EXISTS idx_preset_days ON week_preset_days(preset_id, day_index);
        `);
        await ensureUserProfileSchema(database);
        await ensureIngredientSchema(database);
        await ensureDishSchema(database);
        await ensureWeightSchema(database);
        await ensureMealPlanSchema(database);
        await ensurePresetDaysSchema(database);

        await migrateFromAsyncStorage();
        logger.info('SQLite database initialized successfully');
        return database;
    } catch (error) {
        logger.error('Error initializing database:', error);
        throw error;
    }
};

/** A row of `PRAGMA table_info(<table>)`; only the column name is used. */
interface ColumnInfo {
    name: string;
    /** 1 when the column is NOT NULL. */
    notnull: number;
}

const ensureUserProfileSchema = async (database: SQLiteDatabase): Promise<void> => {
    const tableInfo = await database.getAllAsync<ColumnInfo>('PRAGMA table_info(user_profile)');
    const hasSettingsJson = tableInfo.some((column) => column.name === 'settings_json');
    if (!hasSettingsJson) {
        await database.execAsync('ALTER TABLE user_profile ADD COLUMN settings_json TEXT;');
    }
};

const ensureIngredientSchema = async (database: SQLiteDatabase): Promise<void> => {
    const tableInfo = await database.getAllAsync<ColumnInfo>('PRAGMA table_info(ingredients)');
    const hasStoreSection = tableInfo.some((column) => column.name === 'store_section');
    if (!hasStoreSection) {
        await database.execAsync("ALTER TABLE ingredients ADD COLUMN store_section TEXT DEFAULT 'Sonstiges';");
    }
    // Vitamins and minerals (#528, ADR 0076) and sugar and fibre (#567, ADR 0079) per 100 g came after the table.
    for (const added of ['micronutrients_json', 'sugar_fibre_json']) {
        if (tableInfo.some((column) => column.name === added)) continue;
        await database.execAsync(`ALTER TABLE ingredients ADD COLUMN ${added} TEXT;`);
    }
};

// Where a weigh-in came from (#259) and the day's body fat (#319) came after the table.
const ensureWeightSchema = async (database: SQLiteDatabase): Promise<void> => {
    const tableInfo = await database.getAllAsync<ColumnInfo>('PRAGMA table_info(weight_history)');
    const columnNames = tableInfo.map((column) => column.name);
    if (!columnNames.includes('source')) {
        await database.execAsync('ALTER TABLE weight_history ADD COLUMN source TEXT;');
    }
    if (!columnNames.includes('body_fat')) {
        await database.execAsync('ALTER TABLE weight_history ADD COLUMN body_fat REAL;');
    }
    if (!columnNames.includes('body_fat_source')) {
        await database.execAsync('ALTER TABLE weight_history ADD COLUMN body_fat_source TEXT;');
    }
};

// The dish picture (#288, ADR 0025) and the meal it is filed under (#341) came after the table.
const ensureDishSchema = async (database: SQLiteDatabase): Promise<void> => {
    const tableInfo = await database.getAllAsync<ColumnInfo>('PRAGMA table_info(dishes)');
    if (!tableInfo.some((column) => column.name === 'image')) {
        await database.execAsync('ALTER TABLE dishes ADD COLUMN image TEXT;');
    }
    if (!tableInfo.some((column) => column.name === 'meal_kind')) {
        await database.execAsync('ALTER TABLE dishes ADD COLUMN meal_kind TEXT;');
    }
    if (!tableInfo.some((column) => column.name === 'pending_image')) {
        await database.execAsync('ALTER TABLE dishes ADD COLUMN pending_image TEXT;');
    }
};

const ensureMealPlanSchema = async (database: SQLiteDatabase): Promise<void> => {
    const tableInfo = await database.getAllAsync<ColumnInfo>('PRAGMA table_info(meal_plans)');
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
    // 1 when the meal is cooked on its own day, not from the day before's meal prep (ADR 0023).
    if (!columnNames.includes('freshly_cooked')) {
        await database.execAsync('ALTER TABLE meal_plans ADD COLUMN freshly_cooked INTEGER NOT NULL DEFAULT 0;');
    }
    // What the dish was when the meal was ticked off (ADR 0055).
    if (!columnNames.includes('eaten_json')) {
        await database.execAsync('ALTER TABLE meal_plans ADD COLUMN eaten_json TEXT;');
    }
    // Sugar and fibre of a one-off meal (#567).
    if (!columnNames.includes('one_off_sugar_fibre_json')) {
        await database.execAsync('ALTER TABLE meal_plans ADD COLUMN one_off_sugar_fibre_json TEXT;');
    }

    // Databases from before one-off meals require a dish on every row. SQLite
    // cannot drop NOT NULL from a column, so the table is rebuilt once with the
    // current columns, keeping every row and its id.
    const dishColumn = tableInfo.find((column) => column.name === 'dish_id');
    if (dishColumn?.notnull === 1) {
        await database.withTransactionAsync(async () => {
            await database.execAsync(`
                CREATE TABLE meal_plans_rebuilt (${MEAL_PLANS_COLUMNS});
                INSERT INTO meal_plans_rebuilt (id, date, meal_slot, dish_id, servings_eaten, consumed_at)
                    SELECT id, date, meal_slot, dish_id, servings_eaten, consumed_at FROM meal_plans;
                DROP TABLE meal_plans;
                ALTER TABLE meal_plans_rebuilt RENAME TO meal_plans;
                CREATE INDEX IF NOT EXISTS idx_meal_plan_date ON meal_plans(date);
            `);
        });
    }
};

// Presets from before one-off meals require a dish on every row: the table is
// rebuilt once with the current columns, keeping every row (see ensureMealPlanSchema).
const ensurePresetDaysSchema = async (database: SQLiteDatabase): Promise<void> => {
    const tableInfo = await database.getAllAsync<ColumnInfo>('PRAGMA table_info(week_preset_days)');
    if (tableInfo.some((column) => column.name === 'meal_json')) return;
    await database.withTransactionAsync(async () => {
        await database.execAsync(`
            CREATE TABLE week_preset_days_rebuilt (${PRESET_DAYS_COLUMNS});
            INSERT INTO week_preset_days_rebuilt (id, preset_id, day_index, meal_slot, dish_id)
                SELECT id, preset_id, day_index, meal_slot, dish_id FROM week_preset_days;
            DROP TABLE week_preset_days;
            ALTER TABLE week_preset_days_rebuilt RENAME TO week_preset_days;
            CREATE INDEX IF NOT EXISTS idx_preset_days ON week_preset_days(preset_id, day_index);
        `);
    });
};

/**
 * Parse the profile's settings_json column, tolerating anything unparseable.
 * @param settingsJson - Raw JSON text from the column
 * @returns Parsed settings, or an empty object if absent or invalid
 */
export const parseSettingsJson = (settingsJson: string | null | undefined): RawProfileSettings => {
    if (!settingsJson) return {};
    try {
        return JSON.parse(settingsJson) as RawProfileSettings;
    } catch (error) {
        logger.warn('Invalid settings_json, using defaults:', error);
        return {};
    }
};

let dbInitPromise: Promise<SQLiteDatabase> | null = null;

/**
 * The shared database handle, opening and initialising it on first use.
 * Concurrent callers await one initialisation rather than racing to open the
 * database twice, which previously corrupted NativeStatement handles.
 * @returns The open SQLite database instance
 */
export const getDatabase = async (): Promise<SQLiteDatabase> => {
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
    return dbInitPromise;
};

/**
 * Reset the cached connection so the next getDatabase() call
 * will re-open it.  Called automatically on query errors that
 * look like a stale / corrupted connection.
 */
export const resetDatabaseConnection = (): void => {
    db = null;
    dbInitPromise = null;
};

