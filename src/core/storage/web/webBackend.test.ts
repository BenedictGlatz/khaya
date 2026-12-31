// The web backend turns AsyncStorage blobs, including data in older formats,
// into the shapes of the storage contract. These tests run it against the
// in-memory AsyncStorage mock from jest.setup.js.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './keys';
import {
    deleteMealPlanItemFromDB,
    getMealPlanForDateFromDB,
    getMealPlanForWeekFromDB,
    saveMealPlanItemToDB,
    saveOneOffMealToDB,
} from './mealPlans';
import { getDayNutritionFromDB, getRawMealPlansForRangeFromDB, setMealsConsumedInDB } from './cart';
import {
    deleteWeightEntryFromDB, getMonthlyWeightAverages, getLatestWeightFromDB, loadWeightDeletionsFromDB, loadWeightHistoryFromDB, saveWeightEntryToDB,
} from './weight';
import { getWeekMealDataFromDB, loadAllWeekPresetsFromDB, saveWeekPresetToDB } from './presets';
import { applyDataEntriesToDB, clearAllDataFromDB, exportAllDataFromDB, importAllDataToDB, resetDataInDB } from './maintenance';
import { loadAllIngredientsFromDB, saveIngredientToDB, updateIngredientInDB } from './ingredients';
import { loadAllDishesFromDB, refreshDishTotalsForIngredientInDB, saveDishToDB } from './dishes';
import type { Dish, IngredientInput } from '../types';

const DATE = '2026-03-02';

const dish: Dish = {
    id: 7,
    name: 'Chili',
    servings: 4,
    totalCalories: 2000,
    totalProtein: 120,
    totalCarbs: 200,
    totalFat: 60,
    totalPrice: 8,
    image: null, mealKind: null,
    ingredients: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
};

beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify([dish]));
});

describe('web meal plans', () => {
    it('reports nutrition for the portions eaten, not the whole recipe', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', dish.id, 2);
        const plan = await getMealPlanForDateFromDB(DATE);
        const entry = plan.lunch?.[0];
        expect(entry).toMatchObject({ dishId: 7, dishName: 'Chili', servings: 4, servingsEaten: 2, consumedAt: null });
        expect(entry?.calories).toBe(1000);
        expect(entry?.price).toBe(4);
    });

    it('reads slots stored in the old format as a bare dish id', async () => {
        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify({ [DATE]: { dinner: 7 } }));
        const plan = await getMealPlanForDateFromDB(DATE);
        expect(plan.dinner).toHaveLength(1);
        expect(plan.dinner?.[0]).toMatchObject({ entryId: 'legacy_0', dishId: 7, servingsEaten: 1 });
    });

    it('converts an old-format slot when a dish is added to it', async () => {
        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify({ [DATE]: { dinner: 7 } }));
        await saveMealPlanItemToDB(DATE, 'dinner', 7);
        const plan = await getMealPlanForDateFromDB(DATE);
        expect(plan.dinner).toHaveLength(2);
    });

    it('drops entries whose dish no longer exists', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', 999);
        const plan = await getMealPlanForDateFromDB(DATE);
        expect(plan.lunch).toEqual([]);
    });

    it('deletes one entry by id and removes the slot when it empties', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', 7);
        const entryId = (await getMealPlanForDateFromDB(DATE)).lunch?.[0]?.entryId ?? null;
        await deleteMealPlanItemFromDB(DATE, 'lunch', entryId);
        expect(await getMealPlanForDateFromDB(DATE)).toEqual({});
    });

    it('limits the week view to the requested range', async () => {
        await saveMealPlanItemToDB('2026-03-01', 'lunch', 7);
        await saveMealPlanItemToDB('2026-03-09', 'lunch', 7);
        const week = await getMealPlanForWeekFromDB('2026-03-02', '2026-03-08');
        expect(Object.keys(week)).toEqual([]);
        expect(await getRawMealPlansForRangeFromDB('2026-03-01', '2026-03-31')).toEqual([{ dishId: 7 }, { dishId: 7 }]);
    });
});

describe('web check-off and day nutrition', () => {
    it('ticks meals off and back, counting only ticked meals as consumed', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', 7, 1);
        await saveMealPlanItemToDB(DATE, 'dinner', 7, 1);
        const entryId = (await getMealPlanForDateFromDB(DATE)).lunch?.[0]?.entryId ?? '';

        expect(await setMealsConsumedInDB([entryId], true)).toEqual([{ dishId: 7 }]);
        expect(typeof (await getMealPlanForDateFromDB(DATE)).lunch?.[0]?.consumedAt).toBe('string');

        const day = await getDayNutritionFromDB(DATE);
        expect(day.planned.calories).toBe(1000);
        expect(day.consumed.calories).toBe(500);

        // Already ticked: nothing changes, so no stock is taken twice.
        expect(await setMealsConsumedInDB([entryId, 'does-not-exist'], true)).toEqual([]);
        expect(await setMealsConsumedInDB([entryId], false)).toEqual([{ dishId: 7 }]);
        expect((await getMealPlanForDateFromDB(DATE)).lunch?.[0]?.consumedAt).toBeNull();
    });

    it('ticks a whole day in one go, reporting dishes with their tuning and leaving one-off meals out', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', 7, 1, { '1': 100 });
        await saveOneOffMealToDB(DATE, 'dinner', { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 });
        const plan = await getMealPlanForDateFromDB(DATE);
        const ids = [plan.lunch?.[0]?.entryId ?? '', plan.dinner?.[0]?.entryId ?? ''];

        expect(await setMealsConsumedInDB(ids, true)).toEqual([{ dishId: 7, tuning: { '1': 100 } }]);
        expect((await getDayNutritionFromDB(DATE)).entries.every(entry => entry.consumedAt)).toBe(true);
    });
});

describe('web weight', () => {
    it('keeps where a weigh-in came from, and deletes one noting when, like native', async () => {
        await saveWeightEntryToDB('2026-12-01', 80);
        await saveWeightEntryToDB('2026-12-02', 79.5, null, 'health');
        expect((await loadWeightHistoryFromDB())['2026-12-02']?.source).toBe('health');
        expect(await deleteWeightEntryFromDB('2026-12-02')).toBe(true);
        expect(Object.keys(await loadWeightHistoryFromDB())).toEqual(['2026-12-01']);
        expect(Object.keys(await loadWeightDeletionsFromDB())).toEqual(['2026-12-02']);
    });

    it('keeps the day\'s body fat with a new weight unless told otherwise, like native (#319)', async () => {
        await saveWeightEntryToDB('2026-12-01', 80, null, 'manual', { percent: 18.5, source: 'caliper' });
        await saveWeightEntryToDB('2026-12-01', 79.8, null, 'health');
        expect((await loadWeightHistoryFromDB())['2026-12-01']).toMatchObject({
            weight: 79.8, source: 'health', bodyFat: { percent: 18.5, source: 'caliper' },
        });
        await saveWeightEntryToDB('2026-12-01', 79.8, null, 'health', null);
        expect((await loadWeightHistoryFromDB())['2026-12-01']?.bodyFat).toBeUndefined();
    });

    it('returns the latest weigh-in with its date', async () => {
        await saveWeightEntryToDB('2026-01-01', 80);
        await saveWeightEntryToDB('2026-02-01', 78);
        expect(await getLatestWeightFromDB()).toMatchObject({ date: '2026-02-01', weight: 78 });
    });

    it('averages by month and reports the number of weigh-ins, like native', async () => {
        await saveWeightEntryToDB('2026-01-01', 80);
        await saveWeightEntryToDB('2026-01-15', 82);
        await saveWeightEntryToDB('2026-02-01', 78);
        expect(await getMonthlyWeightAverages()).toEqual([
            { month: '2026-01', avg_weight: 81, entries: 2 },
            { month: '2026-02', avg_weight: 78, entries: 1 },
        ]);
    });
});

describe('web week presets', () => {
    it('stores every slot as a list of dish ids, like native', async () => {
        await saveWeekPresetToDB({ name: 'Cut week', days: { '0': { lunch: 7, dinner: [7, 8] } } });
        const [preset] = await loadAllWeekPresetsFromDB();
        expect(preset?.days).toEqual({ '0': { lunch: [7], dinner: [7, 8] } });
    });

    it('extracts the planned dishes of a week by day position', async () => {
        await saveMealPlanItemToDB('2026-03-03', 'lunch', 7);
        const data = await getWeekMealDataFromDB(['2026-03-02', '2026-03-03']);
        expect(data).toEqual({ '1': { lunch: [7] } });
    });
});

describe('web clear all data', () => {
    it('removes every data key, keeps the import flags and the device preferences', async () => {
        await AsyncStorage.multiSet([
            [STORAGE_KEYS.USER_PROFILE, '{}'],
            [STORAGE_KEYS.MEAL_PLANS, '{}'],
            [STORAGE_KEYS.WEEK_PRESETS, '[]'],
            [`@fit_fuel_dynamic_slots_${DATE}`, '["snack1"]'],
            ['@fit_fuel_setting_tab_order', '[]'],
            ['@fit_fuel_migration_complete', 'true'],
            ['@app_theme', 'dark'],
            ['@app_language', 'de'],
        ]);
        expect(await clearAllDataFromDB()).toBe(true);
        const remaining = [...(await AsyncStorage.getAllKeys())].sort();
        expect(remaining).toEqual(['@app_language', '@app_theme', '@fit_fuel_migration_complete']);
    });
});

describe('web reset of one part', () => {
    // Every kind of entry, so each reset shows what it takes along and what it leaves.
    const fillEverything = () => AsyncStorage.multiSet([
        [STORAGE_KEYS.USER_PROFILE, '{}'],
        [STORAGE_KEYS.INGREDIENTS, '[]'],
        [STORAGE_KEYS.MEAL_PLANS, '{}'],
        [STORAGE_KEYS.WEEK_PRESETS, '[]'],
        [`@fit_fuel_dynamic_slots_${DATE}`, '["snack1"]'],
        ['@fit_fuel_setting_section_names', '{}'],
    ]);
    const remaining = async () => [...(await AsyncStorage.getAllKeys())].sort();

    it('empties the planner, keeping dishes, presets and ingredients', async () => {
        await fillEverything();
        expect(await resetDataInDB('planner')).toBe(true);
        expect(await remaining()).toEqual([
            STORAGE_KEYS.DISHES, STORAGE_KEYS.INGREDIENTS, '@fit_fuel_setting_section_names',
            STORAGE_KEYS.USER_PROFILE, STORAGE_KEYS.WEEK_PRESETS,
        ].sort());
    });

    it('removes the dishes with the planner and the presets, keeping the ingredients', async () => {
        await fillEverything();
        expect(await resetDataInDB('dishes')).toBe(true);
        expect(await remaining()).toEqual([
            STORAGE_KEYS.INGREDIENTS, '@fit_fuel_setting_section_names', STORAGE_KEYS.USER_PROFILE,
        ].sort());
    });

    it('removes the ingredients with everything built on them and the store sections, keeping the profile', async () => {
        await fillEverything();
        expect(await resetDataInDB('ingredients')).toBe(true);
        expect(await remaining()).toEqual([STORAGE_KEYS.USER_PROFILE]);
    });
});

describe('web export', () => {
    it('returns every data entry as stored, without the import flags and device preferences', async () => {
        await AsyncStorage.multiSet([
            [`@fit_fuel_dynamic_slots_${DATE}`, '["snack1"]'],
            ['@fit_fuel_migration_complete', 'true'],
            ['@app_theme', 'dark'],
        ]);
        expect(await exportAllDataFromDB()).toEqual({
            platform: 'web',
            entries: {
                [STORAGE_KEYS.DISHES]: JSON.stringify([dish]),
                [`@fit_fuel_dynamic_slots_${DATE}`]: '["snack1"]',
            },
        });
    });
});

describe('web restore', () => {
    it('replaces the data with the backup, skipping keys that are not data keys', async () => {
        await AsyncStorage.multiSet([[`@fit_fuel_dynamic_slots_${DATE}`, '["snack1"]'], ['@app_theme', 'dark']]);
        const restored = await importAllDataToDB({
            platform: 'web',
            entries: { [STORAGE_KEYS.WEEK_PRESETS]: '[]', '@app_theme': 'light', '@fit_fuel_migration_complete': 'false' },
        });
        expect(restored).toBe(true);
        expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(['@app_theme', STORAGE_KEYS.WEEK_PRESETS]);
        expect(await AsyncStorage.getItem('@app_theme')).toBe('dark');
    });

    it('round-trips an export', async () => {
        const exported = await exportAllDataFromDB();
        if (!exported) throw new Error('export failed');
        await clearAllDataFromDB();
        await importAllDataToDB(exported);
        expect(await AsyncStorage.getItem(STORAGE_KEYS.DISHES)).toBe(JSON.stringify([dish]));
    });

    it('refuses a backup from iOS or Android and changes nothing', async () => {
        expect(await importAllDataToDB({ platform: 'native', tables: {} })).toBe(false);
        expect(await AsyncStorage.getItem(STORAGE_KEYS.DISHES)).toBe(JSON.stringify([dish]));
    });
});

describe('synced entries', () => {
    it('sets and removes single data keys and leaves everything else alone', async () => {
        await AsyncStorage.setItem('@app_theme', 'dark');
        const written = await applyDataEntriesToDB({
            [STORAGE_KEYS.WEEK_PRESETS]: '[]',
            [STORAGE_KEYS.DISHES]: null,
            '@app_theme': 'light',
        });
        expect(written).toBe(true);
        expect(await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS)).toBe('[]');
        expect(await AsyncStorage.getItem(STORAGE_KEYS.DISHES)).toBeNull();
        // Not a data key: the sync never touches device preferences.
        expect(await AsyncStorage.getItem('@app_theme')).toBe('dark');
    });
});

describe('web ids', () => {
    const ingredient: IngredientInput = {
        name: 'Rice',
        gramsPerPackage: 1000,
        caloriesPer100g: 350,
        proteinPer100g: 7,
        carbsPer100g: 78,
        fatPer100g: 1,
        pricePerPackage: 2,
    };

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('gives ingredients saved within the same millisecond different ids', async () => {
        jest.spyOn(Date, 'now').mockReturnValue(1_000_000);

        await saveIngredientToDB(ingredient);
        await saveIngredientToDB({ ...ingredient, name: 'Oats' });
        await saveIngredientToDB({ ...ingredient, name: 'Milk' });

        const ids = (await loadAllIngredientsFromDB()).map(entry => entry.id);
        expect(new Set(ids).size).toBe(3);
    });

    it('gives dishes saved within the same millisecond different ids', async () => {
        jest.spyOn(Date, 'now').mockReturnValue(1_000_000);

        await saveDishToDB({ name: 'Porridge', servings: 1, ingredients: [] });
        await saveDishToDB({ name: 'Risotto', servings: 2, ingredients: [] });

        const ids = (await loadAllDishesFromDB()).map(entry => entry.id);
        expect(new Set(ids).size).toBe(3);
    });
});

describe('web dish totals after an ingredient change', () => {
    const skyr: IngredientInput = {
        name: 'Skyr',
        gramsPerPackage: 500,
        caloriesPer100g: 60,
        proteinPer100g: 11,
        carbsPer100g: 4,
        fatPer100g: 0,
        pricePerPackage: 2,
    };

    it('recalculates the dishes that use the ingredient and leaves the others alone', async () => {
        const saved = await saveIngredientToDB(skyr);
        if (!saved.success) throw new Error('saving the ingredient failed');
        const skyrId = saved.id;
        await saveDishToDB({ name: 'Bowl', servings: 1, ingredients: [{ ingredientId: skyrId, grams: 200 }] });

        await updateIngredientInDB(skyrId, { ...skyr, caloriesPer100g: 70 });
        expect(await refreshDishTotalsForIngredientInDB(skyrId)).toBe(true);

        const dishes = await loadAllDishesFromDB();
        expect(dishes.find(entry => entry.name === 'Bowl')?.totalCalories).toBe(140);
        expect(dishes.find(entry => entry.name === 'Chili')?.totalCalories).toBe(2000);
    });
});

// The same steps as native/micronutrients.test.ts, so both backends behave alike.
describe('web vitamins and minerals of an ingredient', () => {
    const lentils: IngredientInput = {
        name: 'Lentils', gramsPerPackage: 500, caloriesPer100g: 350, proteinPer100g: 24, carbsPer100g: 50, fatPer100g: 1, pricePerPackage: 2,
    };

    it('stores them, keeps them when an update leaves them out, and clears them with an empty set', async () => {
        const saved = await saveIngredientToDB({ ...lentils, micronutrients: { iron: { amount: 6, origin: 'estimate' } } });
        if (!saved.success) throw new Error('saving the ingredient failed');
        const stored = async () => (await loadAllIngredientsFromDB()).find(entry => entry.id === saved.id)?.micronutrients;

        await updateIngredientInDB(saved.id, { ...lentils, name: 'Red lentils' });
        expect(await stored()).toEqual({ iron: { amount: 6, origin: 'estimate' } });
        await updateIngredientInDB(saved.id, { ...lentils, micronutrients: {} });
        expect(await stored()).toEqual({});
    });

    it('has none for an ingredient saved without', async () => {
        await saveIngredientToDB(lentils);
        expect((await loadAllIngredientsFromDB()).find(entry => entry.name === 'Lentils')?.micronutrients).toBeUndefined();
    });
});
