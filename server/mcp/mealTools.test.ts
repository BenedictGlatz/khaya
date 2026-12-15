/**
 * @jest-environment node
 */
// Claude's tools for single planned meals: tune one, plan a one-off, make a dish of a one-off (#182).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { addOneOffMeal, makeDishFromOneOff, tuneMeal } from './mealTools';
import { applyPreset, savePreset } from './presetTools';
import { getWeekPlan } from './readTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readList, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;
const DATE = '2026-12-21';

// Bolognese for 4: 500 g pasta (350 kcal per 100 g) and 800 g sauce (50 kcal per 100 g),
// so one portion is 125 g pasta and 200 g sauce: 437.5 + 100 kcal.
const pasta = { id: 1, name: 'Pasta', caloriesPer100g: 350, proteinPer100g: 12, carbsPer100g: 70, fatPer100g: 2, pricePerKg: 2 };
const sauce = { id: 2, name: 'Sauce', caloriesPer100g: 50, proteinPer100g: 2, carbsPer100g: 8, fatPer100g: 1, pricePerKg: 4 };
const cheese = { id: 3, name: 'Cheese', caloriesPer100g: 400, proteinPer100g: 25, carbsPer100g: 0, fatPer100g: 33, pricePerKg: 12 };
const bolognese = {
    id: 7, name: 'Bolognese', servings: 4, totalCalories: 2150, totalProtein: 76, totalCarbs: 414, totalFat: 18, totalPrice: 4.2,
    ingredients: [{ ingredientId: 1, grams: 500 }, { ingredientId: 2, grams: 800 }],
};
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

const lunchOf = async (date = DATE): Promise<Record<string, unknown>[]> => {
    const plans = await readParts(context, DATA_KEYS.mealPlans, { from: date, to: date });
    const day = plans.get(date) as Record<string, Record<string, unknown>[]> | undefined;
    return day?.lunch ?? [];
};

// Lunch: a Bolognese (eaten already) and a döner without a dish.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.profile, '', { name: 'Me', settings: { weekStartDay: 1 } }),
        stored(DATA_KEYS.ingredients, '1', pasta),
        stored(DATA_KEYS.ingredients, '2', sauce),
        stored(DATA_KEYS.ingredients, '3', cheese),
        stored(DATA_KEYS.dishes, '7', bolognese),
        stored(DATA_KEYS.mealPlans, DATE, {
            lunch: [
                { entryId: 'e1', dishId: 7, servingsEaten: 1, consumedAt: '2026-12-21T12:00:00.000Z' },
                { entryId: 'e2', oneOff: doener, servingsEaten: 1, consumedAt: null },
            ],
        }),
    ]);
});

describe('tune_meal', () => {
    it('changes, leaves out and adds ingredients of one meal, and reports the new nutrition', async () => {
        const result = await tuneMeal(context, {
            date: DATE, entryId: 'e1',
            ingredients: [{ ingredientId: 1, gramsPerPortion: 80 }, { ingredientId: 2, gramsPerPortion: 0 }, { ingredientId: 3, gramsPerPortion: 20 }],
        });
        // 80 g pasta (280 kcal) + 20 g cheese (80 kcal).
        expect(result).toMatchObject({ slot: 'lunch', dish: 'Bolognese', servingsEaten: 1, calories: 360 });
        const [meal] = await lunchOf();
        expect(meal).toMatchObject({ entryId: 'e1', dishId: 7, tuning: { 1: 80, 2: 0, 3: 20 } });
        // It stays checked off, and the dish itself is untouched.
        expect(meal?.consumedAt).toBe('2026-12-21T12:00:00.000Z');
        const dishes = await readList(context, DATA_KEYS.dishes);
        expect(dishes[0]).toMatchObject({ ingredients: bolognese.ingredients });
    });

    it('keeps earlier changes, and lets an ingredient follow the dish again at its own amount', async () => {
        await tuneMeal(context, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 1, gramsPerPortion: 80 }, { ingredientId: 2, gramsPerPortion: 150 }] });
        await tuneMeal(context, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 2, gramsPerPortion: 200 }] });
        const [meal] = await lunchOf();
        expect(meal?.tuning).toEqual({ 1: 80 });
    });

    it('starts again from the dish on reset, storing no tuning, and can set the portions', async () => {
        await tuneMeal(context, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 1, gramsPerPortion: 80 }] });
        const result = await tuneMeal(context, { date: DATE, entryId: 'e1', reset: true, servings: 2 });
        expect(result).toMatchObject({ servingsEaten: 2, tuning: [], calories: 1075 });
        const [meal] = await lunchOf();
        expect(meal).not.toHaveProperty('tuning');
        expect(meal?.servingsEaten).toBe(2);
    });

    it('shows up in get_week_plan', async () => {
        await tuneMeal(context, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 1, gramsPerPortion: 100 }] });
        const plan = await getWeekPlan(context, { start: DATE, days: 1 }) as { days: { meals: Record<string, Record<string, unknown>[]> }[] };
        expect(plan.days[0]?.meals.lunch?.[0]).toMatchObject({
            tuning: [{ ingredientId: 1, ingredient: 'Pasta', gramsPerPortion: 100 }],
            calories: 450,
        });
    });

    it('refuses a one-off meal, an unknown entry and an unknown ingredient', async () => {
        await expect(tuneMeal(context, { date: DATE, entryId: 'e2', ingredients: [] })).rejects.toThrow(/one-off/);
        await expect(tuneMeal(context, { date: DATE, entryId: 'nope', ingredients: [] })).rejects.toThrow(ToolInputError);
        await expect(tuneMeal(context, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 99, gramsPerPortion: 5 }] }))
            .rejects.toThrow(/99/);
        await expect(tuneMeal(context, { date: DATE, entryId: 'e1' })).rejects.toThrow(/ingredients/);
    });
});

describe('add_one_off_meal', () => {
    it('adds a one-off meal to a slot, keeping what is there', async () => {
        const result = await addOneOffMeal(context, {
            date: DATE, slot: 'lunch', name: 'Salad', calories: 300, protein: 10, carbs: 20, fat: 15, servings: 1.5,
        });
        expect(result).toMatchObject({ name: 'Salad', servingsEaten: 1.5, replaced: 0, calories: 450 });
        const lunch = await lunchOf();
        expect(lunch).toHaveLength(3);
        expect(lunch[2]).toMatchObject({ oneOff: { name: 'Salad', calories: 300 }, servingsEaten: 1.5, consumedAt: null });
    });

    it('replaces the slot\'s meals when asked, on a day with nothing planned too', async () => {
        await addOneOffMeal(context, { date: DATE, slot: 'lunch', name: 'Pizza', calories: 900, protein: 40, carbs: 100, fat: 35, replace: true });
        const lunch = await lunchOf();
        expect(lunch).toHaveLength(1);
        expect(lunch[0]?.oneOff).toMatchObject({ name: 'Pizza' });

        await addOneOffMeal(context, { date: '2026-12-22', slot: 'dinner', name: 'Soup', calories: 250, protein: 8, carbs: 30, fat: 9 });
        const plan = await getWeekPlan(context, { start: '2026-12-22', days: 1 }) as { days: { meals: Record<string, unknown[]> }[] };
        expect(plan.days[0]?.meals.dinner?.[0]).toMatchObject({ oneOff: 'Soup', calories: 250 });
    });

    it('refuses impossible values', async () => {
        await expect(addOneOffMeal(context, { date: DATE, slot: 'lunch', name: 'X', calories: -1, protein: 0, carbs: 0, fat: 0 }))
            .rejects.toThrow(/calories/);
        await expect(addOneOffMeal(context, { date: DATE, slot: 'brunch', name: 'X', calories: 1, protein: 0, carbs: 0, fat: 0 }))
            .rejects.toThrow(ToolInputError);
    });
});

describe('make_dish_from_one_off', () => {
    it('saves the recipe as a dish and plans it in the one-off meal\'s place', async () => {
        const result = await makeDishFromOneOff(context, {
            date: DATE, entryId: 'e2', servings: 2,
            ingredients: [{ ingredientId: 1, grams: 300 }, { ingredientId: 3, grams: 100 }],
        });
        // 300 g pasta (1050 kcal) + 100 g cheese (400 kcal), for two.
        expect(result).toMatchObject({
            name: 'Döner', servings: 2, perPortion: { calories: 725 }, oneOffPerPortion: { calories: 700 }, slot: 'lunch',
        });
        const dishId = (result as { dishId: number }).dishId;
        const dishes = await readList(context, DATA_KEYS.dishes);
        expect(dishes).toEqual(expect.arrayContaining([expect.objectContaining({ id: dishId, name: 'Döner', totalCalories: 1450 })]));

        const lunch = await lunchOf();
        expect(lunch[1]).toEqual({ entryId: 'e2', dishId, servingsEaten: 1, consumedAt: null });
    });

    it('takes another name, and refuses a meal that is a dish already', async () => {
        const result = await makeDishFromOneOff(context, { date: DATE, entryId: 'e2', name: 'Home döner', ingredients: [{ ingredientId: 2, grams: 100 }] });
        expect(result).toMatchObject({ name: 'Home döner', servings: 1 });
        await expect(makeDishFromOneOff(context, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 2, grams: 100 }] }))
            .rejects.toThrow(/dish already/);
    });
});

describe('a preset fitted to the target', () => {
    it('keeps the tuned amounts when the week is saved and applied elsewhere', async () => {
        await tuneMeal(context, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 1, gramsPerPortion: 80 }] });
        const saved = await savePreset(context, { name: 'Fitted', start: DATE }) as { id: string };
        await applyPreset(context, { presetId: saved.id, start: '2026-12-28' });
        const lunch = await lunchOf('2026-12-28');
        expect(lunch.find(entry => entry.dishId === 7)).toMatchObject({ tuning: { 1: 80 } });
        expect(lunch.find(entry => entry.oneOff !== undefined)).toMatchObject({ oneOff: { name: 'Döner' } });
    });
});
