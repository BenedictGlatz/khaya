/**
 * @jest-environment node
 */
// Tuned and one-off planned meals as Claude's tools see them (ADR 0019).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { applyPreset, listPresets, savePreset } from './presetTools';
import { checkMeal } from './checkTools';
import { tuneMeal } from './mealTools';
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

describe('get_week_plan and the order of a day', () => {
    it('lists the slots as the planner shows them, with an empty snack, and the meals in that order (#355)', async () => {
        await pushRecords(context.db, ME, [
            stored(`${DATA_KEYS.daySlotsPrefix}${DATE}`, '', ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner']),
            stored(DATA_KEYS.mealPlans, DATE, {
                lunch: [{ entryId: 'e1', dishId: 7, servingsEaten: 1, consumedAt: null }],
                snack1: [{ entryId: 'e2', oneOff: doener, servingsEaten: 1, consumedAt: null }],
            }),
        ].map(record => ({ ...record, updatedAt: 2000 })));
        const result = await getWeekPlan(context, { start: DATE, days: 2 }) as { days: { slots: string[]; meals: Record<string, unknown> }[] };
        expect(result.days[0]?.slots).toEqual(['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'supplements']);
        expect(Object.keys(result.days[0]?.meals ?? {})).toEqual(['snack1', 'lunch']);
        // A day never changed has the main meals only.
        expect(result.days[1]?.slots).toEqual(['breakfast', 'lunch', 'dinner', 'supplements']);
    });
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

describe('presets with tuned and one-off meals', () => {
    it('saves the tuning and the one-off meal, lists them, and plans them again', async () => {
        const saved = await savePreset(context, { name: 'Pasta week', start: DATE }) as { id: string };
        const presets = await readList(context, DATA_KEYS.weekPresets) as { days: unknown }[];
        expect(presets[0]?.days).toEqual({ 0: { lunch: [{ dishId: 7, tuning: { 1: 80 } }, { oneOff: doener }] } });

        const listed = await listPresets(context) as { presets: { days: { meals: Record<string, unknown[]>; calories: number }[] }[] };
        expect(listed.presets[0]?.days[0]).toEqual({
            dayOfWeek: 0,
            meals: { lunch: [{ dishId: 7, dish: 'Bolognese', tuned: true, calories: 380 }, { oneOff: 'Döner', calories: 700 }] },
            calories: 1080,
        });

        // The next Monday gets the same lunch, not eaten yet.
        await applyPreset(context, { presetId: saved.id, start: '2026-12-28' });
        const day = (await readParts(context, DATA_KEYS.mealPlans, { from: '2026-12-28', to: '2026-12-28' })).get('2026-12-28') as Record<string, Record<string, unknown>[]>;
        expect(day.lunch).toEqual([
            expect.objectContaining({ dishId: 7, servingsEaten: 1, tuning: { 1: 80 }, consumedAt: null }),
            expect.objectContaining({ oneOff: doener, servingsEaten: 1, consumedAt: null }),
        ]);
    });
});

describe('eaten meals and later changes of their dish (ADR 0055)', () => {
    const lunch = async (): Promise<Record<string, unknown>[]> => {
        const result = await getWeekPlan(context, { start: DATE, days: 1 }) as { days: { meals: Record<string, Record<string, unknown>[]> }[] };
        return result.days[0]?.meals.lunch ?? [];
    };
    const changeRecipe = () => pushRecords(context.db, ME, [
        { ...stored(DATA_KEYS.dishes, '7', { ...bolognese, name: 'Lasagne', ingredients: [{ ingredientId: 1, grams: 4000 }] }), updatedAt: NOW + 1 },
    ]);

    it('keeps what a meal was when Claude ticked it off, until it is unticked', async () => {
        await checkMeal(context, { date: DATE, slot: 'lunch' });
        await changeRecipe();
        expect((await lunch())[0]).toMatchObject({ dish: 'Bolognese', calories: 380, eaten: true });

        await checkMeal({ ...context, now: () => NOW + 2 }, { date: DATE, entryId: 'e1', eaten: false });
        expect((await lunch())[0]).toMatchObject({ dish: 'Lasagne', calories: 280, eaten: false });
        const day = (await readParts(context, DATA_KEYS.mealPlans, { from: DATE, to: DATE })).get(DATE) as Record<string, object[]>;
        expect(day.lunch?.[0]).not.toHaveProperty('eaten');
        // A one-off meal has its own values and needs no record.
        expect(day.lunch?.[1]).not.toHaveProperty('eaten');
    });

    it('records an eaten meal afresh when it is tuned, but not for other portions', async () => {
        await checkMeal(context, { date: DATE, entryId: 'e1' });
        const later = { ...context, now: () => NOW + 2 };
        await changeRecipe();
        expect(await tuneMeal(later, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 1, gramsPerPortion: 80 }], servings: 2 }))
            .toMatchObject({ calories: 760 });
        // 100 g pasta is all the new recipe has with this change.
        await tuneMeal(later, { date: DATE, entryId: 'e1', ingredients: [{ ingredientId: 1, gramsPerPortion: 100 }] });
        expect((await lunch())[0]).toMatchObject({ dish: 'Lasagne', calories: 700 });
    });
});
