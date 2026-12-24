// Tuned and one-off planned meals on the native backend (ADR 0019), against a
// real in-memory SQLite, including the one-time rebuild of meal_plans.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import type * as Connection from './connection';
import type * as MealPlans from './mealPlans';
import type * as Cart from './cart';
import type * as Presets from './presets';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));

// Loaded per test, after the database for it exists.
const load = () => ({
    connection: jest.requireActual<typeof Connection>('./connection'),
    mealPlans: jest.requireActual<typeof MealPlans>('./mealPlans'),
    cart: jest.requireActual<typeof Cart>('./cart'),
    presets: jest.requireActual<typeof Presets>('./presets'),
});

const DATE = '2026-03-02';
const PASTA = 1;
const SAUCE = 2;
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

// Bolognese for 4: 500 g pasta (350 kcal per 100 g), 800 g sauce (50 kcal per 100 g).
const seedBolognese = (): void => {
    mockDatabase.sqlite.exec(`
        INSERT INTO ingredients (id, name, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g,
            grams_per_package, price_per_package, price_per_kg, grams_in_stock, created_at, updated_at)
        VALUES (1, 'Pasta', 350, 12, 70, 2, 500, 1, 2, 0, '', ''), (2, 'Sauce', 50, 2, 8, 1, 500, 2, 4, 0, '', '');
        INSERT INTO dishes (id, name, servings, total_calories, total_protein, total_carbs, total_fat, total_price, created_at, updated_at)
        VALUES (7, 'Bolognese', 4, 2150, 76, 414, 18, 4.2, '', '');
        INSERT INTO dish_ingredients (dish_id, ingredient_id, grams) VALUES (7, 1, 500), (7, 2, 800);
    `);
};

beforeEach(() => {
    jest.resetModules();
    mockDatabase = sqliteExpo();
});

describe('native check-off', () => {
    it('ticks meals off and back, reporting the dishes whose tick changed with their tuning', async () => {
        const { connection, mealPlans } = load();
        await connection.getDatabase();
        seedBolognese();
        await mealPlans.saveMealPlanItemToDB(DATE, 'lunch', 7, 1, { [String(PASTA)]: 100 });
        await mealPlans.saveOneOffMealToDB(DATE, 'dinner', doener);
        const plan = await mealPlans.getMealPlanForDateFromDB(DATE);
        const ids = [plan.lunch?.[0]?.entryId ?? '', plan.dinner?.[0]?.entryId ?? ''];

        expect(await mealPlans.setMealsConsumedInDB(ids, true)).toEqual([{ dishId: 7, tuning: { [String(PASTA)]: 100 } }]);
        const ticked = await mealPlans.getMealPlanForDateFromDB(DATE);
        expect(typeof ticked.lunch?.[0]?.consumedAt).toBe('string');
        expect(typeof ticked.dinner?.[0]?.consumedAt).toBe('string');

        // Already ticked: nothing changes, so no stock is taken twice.
        expect(await mealPlans.setMealsConsumedInDB(ids, true)).toEqual([]);
        expect(await mealPlans.setMealsConsumedInDB([ids[1] ?? ''], false)).toEqual([]);
        expect(await mealPlans.setMealsConsumedInDB(ids, false)).toEqual([{ dishId: 7, tuning: { [String(PASTA)]: 100 } }]);
        expect((await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]?.consumedAt).toBeNull();
    });
});

describe('native planned meals', () => {
    it('works out a tuned dish from its own grams per portion, and clears it again', async () => {
        const { connection, mealPlans } = load();
        await connection.getDatabase();
        seedBolognese();
        await mealPlans.saveMealPlanItemToDB(DATE, 'lunch', 7);
        const entryId = (await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]?.entryId ?? '';

        expect(await mealPlans.setMealTuningInDB(entryId, { [PASTA]: 80 })).toBe(true);
        const tuned = (await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0];
        expect(tuned).toMatchObject({ dishId: 7, dishName: 'Bolognese', tuning: { [PASTA]: 80 } });
        // 80 g pasta (280 kcal) + 200 g sauce (100 kcal).
        expect(tuned?.calories).toBeCloseTo(380);

        await mealPlans.setMealTuningInDB(entryId, null);
        const plain = (await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0];
        expect(plain?.tuning).toBeUndefined();
        expect(plain?.calories).toBeCloseTo(537.5);
    });

    it('plans a one-off meal without a dish, kept out of the shopping list', async () => {
        const { connection, mealPlans, cart } = load();
        await connection.getDatabase();
        seedBolognese();
        expect(await mealPlans.saveOneOffMealToDB(DATE, 'lunch', doener, 0.5)).toBe(true);
        await mealPlans.saveMealPlanItemToDB(DATE, 'dinner', 7);

        const plan = await mealPlans.getMealPlanForDateFromDB(DATE);
        expect(plan.lunch?.[0]).toMatchObject({ dishId: null, dishName: 'Döner', servingsEaten: 0.5, calories: 350, oneOff: doener });
        expect((await mealPlans.getDayNutritionFromDB(DATE)).planned.calories).toBeCloseTo(350 + 537.5);
        expect((await mealPlans.getMealPlanForWeekFromDB(DATE, DATE))[DATE]?.lunch?.[0]?.calories).toBe(350);
        expect(await cart.getRawMealPlansForRangeFromDB(DATE, DATE)).toEqual([{ dishId: 7 }]);
    });

    it('marks a meal cooked fresh and takes the mark off again', async () => {
        const { connection, mealPlans } = load();
        await connection.getDatabase();
        seedBolognese();
        await mealPlans.saveMealPlanItemToDB(DATE, 'lunch', 7);
        const entryId = (await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]?.entryId ?? '';
        expect(await mealPlans.setMealFreshlyCookedInDB(entryId, true)).toBe(true);
        expect((await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]?.freshlyCooked).toBe(true);
        expect((await mealPlans.getMealPlanForWeekFromDB(DATE, DATE))[DATE]?.lunch?.[0]?.freshlyCooked).toBe(true);
        await mealPlans.setMealFreshlyCookedInDB(entryId, false);
        expect((await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]?.freshlyCooked).toBeUndefined();
    });

    it('hands the shopping list the portions and the tuning, and removes the tuning with the meal', async () => {
        const { connection, mealPlans, cart } = load();
        await connection.getDatabase();
        seedBolognese();
        await mealPlans.saveMealPlanItemToDB(DATE, 'lunch', 7, 2);
        const entryId = (await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]?.entryId ?? '';
        await mealPlans.setMealTuningInDB(entryId, { [SAUCE]: 0 });
        expect(await cart.getRawMealPlansForRangeFromDB(DATE, DATE)).toEqual([{ dishId: 7, servingsEaten: 2, tuning: { [SAUCE]: 0 } }]);

        await mealPlans.deleteMealPlanItemFromDB(DATE, 'lunch', entryId);
        expect(mockDatabase.sqlite.prepare('SELECT COUNT(*) AS n FROM meal_plan_tuning').get()).toEqual({ n: 0 });
    });

    it('rebuilds an old meal_plans table once, keeping its rows and ids', async () => {
        // The table as versions before one-off meals created it.
        mockDatabase.sqlite.exec(`
            CREATE TABLE meal_plans (
                id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, meal_slot TEXT NOT NULL,
                dish_id INTEGER NOT NULL, servings_eaten REAL DEFAULT 1, consumed_at TEXT,
                FOREIGN KEY (dish_id) REFERENCES dishes(id)
            );
            INSERT INTO meal_plans (id, date, meal_slot, dish_id, servings_eaten) VALUES (41, '${DATE}', 'lunch', 7, 2);
        `);
        const { connection, mealPlans } = load();
        await connection.getDatabase();
        seedBolognese();

        const columns = mockDatabase.sqlite.prepare('PRAGMA table_info(meal_plans)').all() as { name: string; notnull: number }[];
        expect(columns.find(column => column.name === 'dish_id')?.notnull).toBe(0);
        expect(columns.map(column => column.name)).toContain('one_off_name');
        expect((await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]).toMatchObject({ entryId: '41', dishId: 7, servingsEaten: 2 });
        expect(await mealPlans.saveOneOffMealToDB(DATE, 'dinner', doener)).toBe(true);
    });

    it('keeps tuning and one-off meals in a preset, and plans a tuned dish in one step', async () => {
        const { connection, mealPlans, presets } = load();
        await connection.getDatabase();
        seedBolognese();
        await mealPlans.saveMealPlanItemToDB(DATE, 'lunch', 7, 1.5, { [PASTA]: 80 });
        await mealPlans.saveOneOffMealToDB(DATE, 'dinner', doener);
        expect((await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0]?.tuning).toEqual({ [PASTA]: 80 });

        const days = await presets.getWeekMealDataFromDB([DATE]);
        expect(days).toEqual({ 0: { lunch: [{ dishId: 7, servingsEaten: 1.5, tuning: { [PASTA]: 80 } }], dinner: [{ oneOff: doener }] } });
        await presets.saveWeekPresetToDB({ name: 'Week', days: { ...days, 1: { lunch: [7] } } });
        expect((await presets.loadAllWeekPresetsFromDB())[0]?.days).toEqual({ ...days, 1: { lunch: [7] } });
    });

    it('rebuilds an old week_preset_days table once, keeping its rows', async () => {
        mockDatabase.sqlite.exec(`
            CREATE TABLE week_presets (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL);
            CREATE TABLE week_preset_days (
                id INTEGER PRIMARY KEY AUTOINCREMENT, preset_id TEXT NOT NULL, day_index INTEGER NOT NULL,
                meal_slot TEXT NOT NULL, dish_id INTEGER NOT NULL
            );
            INSERT INTO week_presets VALUES ('p1', 'Old week', '2026-01-01');
            INSERT INTO week_preset_days (preset_id, day_index, meal_slot, dish_id) VALUES ('p1', 2, 'dinner', 7);
        `);
        const { connection, presets } = load();
        await connection.getDatabase();
        const columns = mockDatabase.sqlite.prepare('PRAGMA table_info(week_preset_days)').all() as { name: string; notnull: number }[];
        expect(columns.find(column => column.name === 'dish_id')?.notnull).toBe(0);
        expect((await presets.loadAllWeekPresetsFromDB())[0]).toMatchObject({ name: 'Old week', days: { 2: { dinner: [7] } } });
    });
});

describe('eaten meals keep what they were on native (ADR 0055)', () => {
    const start = async () => {
        const { connection, mealPlans } = load();
        await connection.getDatabase();
        seedBolognese();
        await mealPlans.saveMealPlanItemToDB(DATE, 'lunch', 7);
        const lunch = async () => (await mealPlans.getMealPlanForDateFromDB(DATE)).lunch?.[0];
        return { mealPlans, lunch, id: (await lunch())?.entryId ?? '' };
    };
    const changeRecipe = (): void => mockDatabase.sqlite.exec("UPDATE dishes SET name = 'Lasagne', total_calories = 4000 WHERE id = 7");

    it('leaves an eaten meal alone when its dish changes or goes', async () => {
        const { mealPlans, lunch, id } = await start();
        await mealPlans.setMealsConsumedInDB([id], true);
        changeRecipe();
        expect(await lunch()).toMatchObject({ dishName: 'Bolognese', calories: 537.5 });

        await mealPlans.setMealsConsumedInDB([id], false);
        expect(await lunch()).toMatchObject({ dishName: 'Lasagne', calories: 1000 });

        await mealPlans.setMealsConsumedInDB([id], true);
        mockDatabase.sqlite.exec('DELETE FROM dishes');
        expect(await lunch()).toMatchObject({ dishName: 'Lasagne', calories: 1000, servings: 1 });
    });

    it('records an eaten meal afresh when its amounts are changed', async () => {
        const { mealPlans, lunch, id } = await start();
        await mealPlans.setMealsConsumedInDB([id], true);
        await mealPlans.setMealTuningInDB(id, { [PASTA]: 80 });
        changeRecipe();
        expect((await lunch())?.calories).toBe(380);
    });

    it('gives meals eaten before there were records theirs', async () => {
        const { mealPlans, lunch } = await start();
        mockDatabase.sqlite.exec("UPDATE meal_plans SET consumed_at = '2026-03-02T12:00:00.000Z'");
        expect(await mealPlans.keepEatenMealsInDB()).toBe(true);
        changeRecipe();
        expect((await lunch())?.calories).toBe(537.5);
    });
});
