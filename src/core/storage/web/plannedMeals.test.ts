// Tuned and one-off planned meals on the web backend (ADR 0019), against the
// in-memory AsyncStorage mock from jest.setup.js.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './keys';
import type { StoredMealPlans } from './keys';
import { getMealPlanForDateFromDB, getMealPlanForWeekFromDB, saveMealPlanItemToDB, saveOneOffMealToDB } from './mealPlans';
import {
    getDayNutritionFromDB, getRawMealPlansForRangeFromDB, keepEatenMealsInDB, setMealFreshlyCookedInDB, setMealTuningInDB,
    setMealsConsumedInDB, updateMealServingsInDB,
} from './cart';
import { getWeekMealDataFromDB, loadAllWeekPresetsFromDB, saveWeekPresetToDB } from './presets';
import type { Dish, Ingredient } from '../types';

const DATE = '2026-03-02';
const PASTA = 1;
const SAUCE = 2;

const ingredient = (id: number, name: string, caloriesPer100g: number): Ingredient => ({
    id,
    name,
    caloriesPer100g,
    proteinPer100g: 10,
    carbsPer100g: 0,
    fatPer100g: 0,
    gramsPerPackage: 500,
    pricePerPackage: 1,
    pricePerKg: 2,
    gramsInStock: 0,
    storeSection: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
});

// Serves 4: 500 g pasta (350 kcal per 100 g) and 800 g sauce (50 kcal per 100 g).
const bolognese: Dish = {
    id: 7,
    name: 'Bolognese',
    servings: 4,
    totalCalories: 2150,
    totalProtein: 130,
    totalCarbs: 0,
    totalFat: 0,
    totalPrice: 2.6,
    image: null, mealKind: null,
    ingredients: [{ ingredientId: PASTA, grams: 500 }, { ingredientId: SAUCE, grams: 800 }],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
};

const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

beforeEach(async () => {
    await AsyncStorage.clear();
    await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify([bolognese]));
    await AsyncStorage.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify([ingredient(PASTA, 'Pasta', 350), ingredient(SAUCE, 'Sauce', 50)]));
});

const firstLunch = async () => (await getMealPlanForDateFromDB(DATE)).lunch?.[0];

describe('meals cooked fresh on the web', () => {
    it('marks a meal cooked fresh and takes the mark off again', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', bolognese.id);
        const entryId = (await firstLunch())?.entryId ?? '';
        expect(await setMealFreshlyCookedInDB(entryId, true)).toBe(true);
        expect((await firstLunch())?.freshlyCooked).toBe(true);
        expect((await getMealPlanForWeekFromDB(DATE, DATE))[DATE]?.lunch?.[0]?.freshlyCooked).toBe(true);
        await setMealFreshlyCookedInDB(entryId, false);
        expect((await firstLunch())?.freshlyCooked).toBeUndefined();
        const stored = JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS)) ?? '{}') as StoredMealPlans;
        expect(JSON.stringify(stored)).not.toContain('freshlyCooked');
    });
});

describe('tuned planned dishes on the web', () => {
    it('works out a tuned dish from its own grams per portion', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', bolognese.id);
        const entryId = (await firstLunch())?.entryId ?? '';
        expect((await firstLunch())?.calories).toBeCloseTo(537.5);

        // 80 g pasta (280 kcal) + 200 g sauce (100 kcal).
        expect(await setMealTuningInDB(entryId, { [PASTA]: 80 })).toBe(true);
        const tuned = await firstLunch();
        expect(tuned).toMatchObject({ dishId: 7, dishName: 'Bolognese', tuning: { [PASTA]: 80 } });
        expect(tuned?.calories).toBeCloseTo(380);
    });

    it('clears the tuning, so the meal is the dish again', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', bolognese.id);
        const entryId = (await firstLunch())?.entryId ?? '';
        await setMealTuningInDB(entryId, { [PASTA]: 80 });
        await setMealTuningInDB(entryId, null);
        const plain = await firstLunch();
        expect(plain?.tuning).toBeUndefined();
        expect(plain?.calories).toBeCloseTo(537.5);
    });

    it('hands the shopping list the portions and the tuning', async () => {
        await saveMealPlanItemToDB(DATE, 'dinner', bolognese.id, 2);
        await saveMealPlanItemToDB(DATE, 'lunch', bolognese.id);
        await setMealTuningInDB((await firstLunch())?.entryId ?? '', { [PASTA]: 80 });
        expect(await getRawMealPlansForRangeFromDB(DATE, DATE)).toEqual(expect.arrayContaining([
            { dishId: 7, tuning: { [PASTA]: 80 } },
            { dishId: 7, servingsEaten: 2 },
        ]));
    });
});

describe('one-off meals on the web', () => {
    it('plans a meal without a dish, counted by its own values', async () => {
        expect(await saveOneOffMealToDB(DATE, 'lunch', doener, 0.5)).toBe(true);
        const meal = await firstLunch();
        expect(meal).toMatchObject({ dishId: null, dishName: 'Döner', servings: 1, servingsEaten: 0.5, oneOff: doener });
        expect(meal?.calories).toBe(350);
        expect(meal?.price).toBe(0);
    });

    it('stores it without a dish id, and keeps it out of the shopping list', async () => {
        await saveOneOffMealToDB(DATE, 'lunch', doener);
        const stored = JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS)) ?? '{}') as StoredMealPlans;
        const lunch = stored[DATE]?.lunch;
        expect(Array.isArray(lunch) && typeof lunch[0] === 'object' ? lunch[0].dishId : 'missing').toBeUndefined();
        expect(await getRawMealPlansForRangeFromDB(DATE, DATE)).toEqual([]);
    });

    it('counts towards the day and the week', async () => {
        await saveOneOffMealToDB(DATE, 'lunch', doener);
        await saveMealPlanItemToDB(DATE, 'dinner', bolognese.id);
        expect((await getDayNutritionFromDB(DATE)).planned.calories).toBeCloseTo(700 + 537.5);
        const week = await getMealPlanForWeekFromDB(DATE, DATE);
        expect(week[DATE]?.lunch?.[0]).toMatchObject({ dishId: null, dishName: 'Döner', calories: 700 });
    });
});

describe('presets on the web keep tuning and one-off meals', () => {
    it('saves a week with them, and plans a tuned dish in one step', async () => {
        await saveMealPlanItemToDB(DATE, 'lunch', bolognese.id, 1.5, { [PASTA]: 80 });
        await saveOneOffMealToDB(DATE, 'dinner', doener);
        expect((await firstLunch())?.tuning).toEqual({ [PASTA]: 80 });

        const days = await getWeekMealDataFromDB([DATE]);
        expect(days).toEqual({ 0: { lunch: [{ dishId: 7, servingsEaten: 1.5, tuning: { [PASTA]: 80 } }], dinner: [{ oneOff: doener }] } });
        await saveWeekPresetToDB({ name: 'Week', days });
        expect((await loadAllWeekPresetsFromDB())[0]?.days).toEqual(days);
    });
});

describe('eaten meals keep what they were on the web (ADR 0055)', () => {
    const plan = async (): Promise<string> => {
        await saveMealPlanItemToDB(DATE, 'lunch', bolognese.id);
        return (await firstLunch())?.entryId ?? '';
    };
    const changeRecipe = () => AsyncStorage.setItem(
        STORAGE_KEYS.DISHES, JSON.stringify([{ ...bolognese, name: 'Lasagne', totalCalories: 4000 }]),
    );

    it('leaves an eaten meal alone when its dish changes, and follows the dish while planned', async () => {
        const id = await plan();
        await setMealsConsumedInDB([id], true);
        await changeRecipe();
        expect(await firstLunch()).toMatchObject({ dishName: 'Bolognese', calories: 537.5 });
        expect((await getDayNutritionFromDB(DATE)).consumed.calories).toBe(537.5);

        // Other portions of what was eaten.
        await updateMealServingsInDB(id, 2);
        expect((await firstLunch())?.calories).toBe(1075);

        // Unticked it is the dish again; ticked again it takes the dish as it is now.
        await setMealsConsumedInDB([id], false);
        expect(await firstLunch()).toMatchObject({ dishName: 'Lasagne', calories: 2000 });
        await setMealsConsumedInDB([id], true);
        expect(await firstLunch()).toMatchObject({ dishName: 'Lasagne', calories: 2000 });
    });

    it('still shows an eaten meal whose dish was deleted, also after unticking it', async () => {
        const id = await plan();
        await setMealsConsumedInDB([id], true);
        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, '[]');
        expect(await firstLunch()).toMatchObject({ dishName: 'Bolognese', calories: 537.5, servings: 1 });
        await setMealsConsumedInDB([id], false);
        expect(await firstLunch()).toMatchObject({ dishName: 'Bolognese', calories: 537.5, consumedAt: null });
    });

    it('records an eaten meal afresh when its amounts are changed', async () => {
        const id = await plan();
        await setMealsConsumedInDB([id], true);
        await setMealTuningInDB(id, { [PASTA]: 80 });
        // 80 g pasta (280 kcal) and 200 g sauce (100 kcal).
        await changeRecipe();
        expect((await firstLunch())?.calories).toBe(380);
    });

    it('gives meals eaten before there were records theirs, and writes nothing otherwise', async () => {
        const old: StoredMealPlans = {
            [DATE]: { lunch: [
                { entryId: 'old', dishId: 7, consumedAt: '2026-03-02T12:00:00.000Z' },
                { entryId: 'planned', dishId: 7, consumedAt: null },
                { entryId: 'gone', dishId: 99, consumedAt: '2026-03-02T12:00:00.000Z' },
            ] },
        };
        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(old));
        expect(await keepEatenMealsInDB()).toBe(true);
        await changeRecipe();
        expect((await getMealPlanForDateFromDB(DATE)).lunch?.map(meal => meal.calories)).toEqual([537.5, 1000]);

        const before = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        await keepEatenMealsInDB();
        expect(await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS)).toBe(before);
    });
});
