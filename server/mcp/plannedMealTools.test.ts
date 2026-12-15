/**
 * @jest-environment node
 */
// Tuned and one-off planned meals as Claude's tools see them (ADR 0019).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { savePreset } from './presetTools';
import { getWeekPlan } from './readTools';
import { DATA_KEYS, readList, readParts } from './userRecords';
import type { ToolContext } from './userRecords';
import { setMeal } from './writeTools';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;
const DATE = '2026-12-21';

// Bolognese for 4: 500 g pasta (350 kcal per 100 g) and 800 g sauce (50 kcal per 100 g).
const pasta = { id: 1, name: 'Pasta', caloriesPer100g: 350, proteinPer100g: 12, carbsPer100g: 70, fatPer100g: 2, pricePerKg: 2 };
const sauce = { id: 2, name: 'Sauce', caloriesPer100g: 50, proteinPer100g: 2, carbsPer100g: 8, fatPer100g: 1, pricePerKg: 4 };
const bolognese = {
    id: 7, name: 'Bolognese', servings: 4, totalCalories: 2150, totalProtein: 76, totalCarbs: 414, totalFat: 18, totalPrice: 4.2,
    ingredients: [{ ingredientId: 1, grams: 500 }, { ingredientId: 2, grams: 800 }],
};
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

// Lunch: the Bolognese with 80 g pasta a portion, and a döner without a dish.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.profile, '', { name: 'Me', settings: { weekStartDay: 1 } }),
        stored(DATA_KEYS.ingredients, '1', pasta),
        stored(DATA_KEYS.ingredients, '2', sauce),
        stored(DATA_KEYS.dishes, '7', bolognese),
        stored(DATA_KEYS.mealPlans, DATE, {
            lunch: [
                { entryId: 'e1', dishId: 7, servingsEaten: 1, consumedAt: null, tuning: { 1: 80 } },
                { entryId: 'e2', oneOff: doener, servingsEaten: 1, consumedAt: null },
            ],
        }),
    ]);
});

describe('get_week_plan with tuned and one-off meals', () => {
    it('reports the tuned amounts and the one-off meal, and counts both', async () => {
        const result = await getWeekPlan(context, { start: DATE, days: 1 }) as {
            days: { meals: Record<string, Record<string, unknown>[]>; total: { calories: number } }[];
        };
        const lunch = result.days[0]?.meals.lunch ?? [];
        // 80 g pasta (280 kcal) + 200 g sauce (100 kcal).
        expect(lunch[0]).toMatchObject({
            dishId: 7, dish: 'Bolognese', calories: 380,
            tuning: [{ ingredientId: 1, ingredient: 'Pasta', gramsPerPortion: 80 }],
        });
        expect(lunch[1]).toMatchObject({ oneOff: 'Döner', calories: 700, servingsEaten: 1 });
        expect(result.days[0]?.total.calories).toBe(1080);
    });
});

describe('set_meal beside a one-off meal', () => {
    it('keeps the one-off meal and the tuning of a dish that stays', async () => {
        await setMeal(context, { date: DATE, slot: 'lunch', dishes: [{ dishId: 7, servings: 2 }] });
        const day = (await readParts(context, DATA_KEYS.mealPlans, { from: DATE, to: DATE })).get(DATE) as Record<string, unknown[]>;
        expect(day.lunch).toEqual([
            { entryId: 'e1', dishId: 7, servingsEaten: 2, consumedAt: null, tuning: { 1: 80 } },
            { entryId: 'e2', oneOff: doener, servingsEaten: 1, consumedAt: null },
        ]);
    });

    it('removes only the dishes on an empty list', async () => {
        await setMeal(context, { date: DATE, slot: 'lunch', dishes: [] });
        const day = (await readParts(context, DATA_KEYS.mealPlans, { from: DATE, to: DATE })).get(DATE) as Record<string, unknown[]>;
        expect(day.lunch).toEqual([{ entryId: 'e2', oneOff: doener, servingsEaten: 1, consumedAt: null }]);
    });
});

describe('save_preset with a one-off meal', () => {
    it('keeps the dish and leaves out the one-off meal', async () => {
        await savePreset(context, { name: 'Pasta week', start: DATE });
        const presets = await readList(context, DATA_KEYS.weekPresets) as { days: Record<string, Record<string, number[]>> }[];
        expect(presets[0]?.days).toEqual({ 0: { lunch: [7] } });
    });
});
