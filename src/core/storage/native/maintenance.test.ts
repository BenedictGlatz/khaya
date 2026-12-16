// Resetting one part of the data on the native backend, against a real
// in-memory SQLite with its foreign keys.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import type * as Connection from './connection';
import type * as Maintenance from './maintenance';
import type { DataReset } from '../types';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));

// Loaded per test, after the database for it exists.
const load = () => ({
    connection: jest.requireActual<typeof Connection>('./connection'),
    maintenance: jest.requireActual<typeof Maintenance>('./maintenance'),
});

const COUNTED_TABLES = [
    'ingredients', 'dishes', 'dish_ingredients', 'meal_plans', 'meal_plan_tuning',
    'week_presets', 'week_preset_days', 'dynamic_slots', 'user_profile', 'app_settings',
] as const;

// One row in every table a reset may touch, and a profile that none touches.
const fillEverything = (): void => {
    mockDatabase.sqlite.exec(`
        INSERT INTO ingredients (id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g,
            grams_per_package, price_per_package, price_per_kg, grams_in_stock, created_at, updated_at)
        VALUES (1, 'Pasta', 350, 12, 70, 2, 500, 1, 2, 0, '', '');
        INSERT INTO dishes (id, name, servings, total_calories, total_protein, total_carbs, total_fat, total_price, created_at, updated_at)
        VALUES (7, 'Pasta', 4, 1750, 60, 350, 10, 1, '', '');
        INSERT INTO dish_ingredients (dish_id, ingredient_id, grams) VALUES (7, 1, 500);
        INSERT INTO user_profile (id, name) VALUES (1, 'Kim');
        INSERT INTO app_settings (key, value) VALUES ('section_names', '{"1":"Bakery"}'), ('week_start', '1');
    `);
};

// How many rows each counted table holds.
const counts = (): Record<string, number> => {
    const result: Record<string, number> = {};
    for (const table of COUNTED_TABLES) {
        const row = mockDatabase.sqlite.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number };
        result[table] = row.count;
    }
    return result;
};

// Fills a fresh database, plans the dish and keeps a preset of it, then resets one part.
const resetAfterFilling = async (part: DataReset): Promise<Record<string, number>> => {
    const { connection, maintenance } = load();
    const database = await connection.getDatabase();
    fillEverything();
    await database.runAsync("INSERT INTO meal_plans (id, date, meal_slot, dish_id) VALUES (1, '2026-03-02', 'lunch', 7)");
    await database.runAsync('INSERT INTO meal_plan_tuning (meal_plan_id, ingredient_id, grams) VALUES (1, 1, 80)');
    await database.runAsync(`INSERT INTO dynamic_slots (date, slots_json) VALUES ('2026-03-02', '["snack1"]')`);
    await database.runAsync("INSERT INTO week_presets (id, name, created_at) VALUES ('3', 'Week', '')");
    await database.runAsync("INSERT INTO week_preset_days (preset_id, day_index, meal_slot, dish_id) VALUES ('3', 1, 'lunch', 7)");
    expect(await maintenance.resetDataInDB(part)).toBe(true);
    return counts();
};

beforeEach(() => {
    jest.resetModules();
    mockDatabase = sqliteExpo();
});

describe('native reset of one part', () => {
    it('empties the planner, keeping dishes, presets and ingredients', async () => {
        expect(await resetAfterFilling('planner')).toEqual({
            ingredients: 1, dishes: 1, dish_ingredients: 1, meal_plans: 0, meal_plan_tuning: 0,
            week_presets: 1, week_preset_days: 1, dynamic_slots: 0, user_profile: 1, app_settings: 2,
        });
    });

    it('removes the dishes with the planner and the presets, keeping the ingredients', async () => {
        expect(await resetAfterFilling('dishes')).toEqual({
            ingredients: 1, dishes: 0, dish_ingredients: 0, meal_plans: 0, meal_plan_tuning: 0,
            week_presets: 0, week_preset_days: 0, dynamic_slots: 0, user_profile: 1, app_settings: 2,
        });
    });

    it('removes the ingredients with everything built on them and the store sections, keeping the profile and other settings', async () => {
        expect(await resetAfterFilling('ingredients')).toEqual({
            ingredients: 0, dishes: 0, dish_ingredients: 0, meal_plans: 0, meal_plan_tuning: 0,
            week_presets: 0, week_preset_days: 0, dynamic_slots: 0, user_profile: 1, app_settings: 1,
        });
    });
});
