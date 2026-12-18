/**
 * @jest-environment node
 */
// Claude checks off planned meals (#221), as the planner's check boxes do, and the stock follows (#245).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { checkMeal } from './checkTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const DATE = '2026-12-16';
const NOW = Date.parse(`${DATE}T08:30:00Z`);
const EARLIER = '2026-12-16T07:00:00.000Z';

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

let context: ToolContext;

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        // Porridge for 1: 80 g oats; 200 g oats in stock.
        stored(DATA_KEYS.dishes, '7', { id: 7, name: 'Porridge', servings: 1, ingredients: [{ ingredientId: 3, grams: 80 }] }),
        stored(DATA_KEYS.ingredients, '3', { id: 3, name: 'Oats', gramsInStock: 200, gramsPerPackage: 500 }),
        stored(DATA_KEYS.mealPlans, DATE, {
            breakfast: [{ entryId: 'a', dishId: 7, consumedAt: null }, { entryId: 'b', oneOff: doener }],
            lunch: [{ entryId: 'c', dishId: 7, consumedAt: EARLIER }],
        }),
    ]);
});

const storedDay = async (): Promise<Record<string, Record<string, unknown>[]>> =>
    (await readParts(context, DATA_KEYS.mealPlans)).get(DATE) as Record<string, Record<string, unknown>[]>;

describe('check_meal', () => {
    it('checks off every meal of a slot, with the time it was checked off', async () => {
        expect(await checkMeal(context, { date: DATE, slot: 'breakfast' })).toEqual({
            meals: [
                { date: DATE, entryId: 'a', slot: 'breakfast', name: 'Porridge', eaten: true },
                { date: DATE, entryId: 'b', slot: 'breakfast', name: 'Döner', eaten: true },
            ],
            // The porridge takes its oats; the döner has no ingredients.
            stock: [{ ingredient: 'Oats', gramsInStock: 120 }],
        });
        const day = await storedDay();
        expect(day.breakfast?.map(entry => entry.consumedAt)).toEqual([new Date(NOW).toISOString(), new Date(NOW).toISOString()]);
        // The other slot is left as it was.
        expect(day.lunch?.[0]?.consumedAt).toBe(EARLIER);
    });

    it('keeps the time of a meal already eaten, and marks one as not eaten again', async () => {
        await checkMeal(context, { date: DATE, entryId: 'c' });
        expect((await storedDay()).lunch?.[0]?.consumedAt).toBe(EARLIER);

        await checkMeal(context, { date: DATE, entryId: 'c', eaten: false });
        expect((await storedDay()).lunch?.[0]?.consumedAt).toBeNull();
    });

    it('puts the stock back when a meal is marked as not eaten', async () => {
        expect(await checkMeal(context, { date: DATE, entryId: 'c', eaten: false })).toMatchObject({ stock: [{ ingredient: 'Oats', gramsInStock: 280 }] });
        // Already not eaten: the stock is not given back twice.
        expect(await checkMeal(context, { date: DATE, entryId: 'c', eaten: false })).toMatchObject({ stock: [] });
    });

    it('checks off a whole day, or a week of days, in one call', async () => {
        await pushRecords(context.db, ME, [stored(DATA_KEYS.mealPlans, '2026-12-18', { dinner: [{ entryId: 'd', dishId: 7, consumedAt: null }] })]);
        const week = await checkMeal(context, { date: DATE, days: 7 }) as { meals: { entryId: string }[]; stock: unknown };
        expect(week.meals.map(meal => meal.entryId)).toEqual(['a', 'b', 'c', 'd']);
        // a and d were not eaten yet: 2 × 80 g oats.
        expect(week.stock).toEqual([{ ingredient: 'Oats', gramsInStock: 40 }]);
        expect((await readParts(context, DATA_KEYS.mealPlans)).get('2026-12-18')).toMatchObject({ dinner: [{ consumedAt: new Date(NOW).toISOString() }] });

        const day = await checkMeal(context, { date: DATE, eaten: false }) as { meals: unknown[] };
        expect(day.meals).toHaveLength(3);
        expect((await storedDay()).breakfast?.every(entry => entry.consumedAt === null)).toBe(true);
    });

    it('refuses an unknown meal, an empty slot or range, both entryId and slot, or days with an entryId', async () => {
        await expect(checkMeal(context, { date: DATE, entryId: 'zz' })).rejects.toThrow('No meal on 2026-12-16 has the entryId "zz"');
        await expect(checkMeal(context, { date: DATE, slot: 'dinner' })).rejects.toThrow('Nothing is planned for dinner');
        await expect(checkMeal(context, { date: '2027-01-01', days: 3 })).rejects.toThrow('Nothing is planned from 2027-01-01 to 2027-01-03');
        await expect(checkMeal(context, { date: DATE, entryId: 'a', slot: 'breakfast' })).rejects.toThrow(ToolInputError);
        await expect(checkMeal(context, { date: DATE, entryId: 'a', days: 2 })).rejects.toThrow(ToolInputError);
        await expect(checkMeal(context, { date: DATE, entryId: 'a', eaten: 'yes' })).rejects.toThrow(ToolInputError);
    });
});
