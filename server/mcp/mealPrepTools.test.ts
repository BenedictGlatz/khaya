/**
 * @jest-environment node
 */
// Claude reads the meal preps and how much to cook, and marks meals cooked fresh (#241).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { mealPrepsIn, setMealPrep } from './mealPrepTools';
import { getCheckedWeekPlan } from './targetTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

// Chili for 2: 200 g rice and 400 g tofu. Planned for dinner Saturday to Monday, one portion each,
// and on Wednesday once more after a gap.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => Date.parse('2026-12-18T12:00:00Z') };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.dishes, '7', {
            id: 7, name: 'Chili', servings: 2, totalCalories: 1600, totalProtein: 90, totalCarbs: 150, totalFat: 50, totalPrice: 4,
            ingredients: [{ ingredientId: 1, grams: 200 }, { ingredientId: 2, grams: 400 }],
        }),
        stored(DATA_KEYS.ingredients, '1', { id: 1, name: 'Rice' }),
        stored(DATA_KEYS.ingredients, '2', { id: 2, name: 'Tofu' }),
        stored(DATA_KEYS.mealPlans, '2026-12-19', { dinner: [{ entryId: 'sat', dishId: 7, servingsEaten: 1 }] }),
        stored(DATA_KEYS.mealPlans, '2026-12-20', { dinner: [{ entryId: 'sun', dishId: 7, servingsEaten: 1 }], lunch: [{ entryId: 'kebab', oneOff: doener }] }),
        stored(DATA_KEYS.mealPlans, '2026-12-21', { dinner: [{ entryId: 'mon', dishId: 7, servingsEaten: 1.5 }] }),
        stored(DATA_KEYS.mealPlans, '2026-12-23', { dinner: [{ entryId: 'wed', dishId: 7, servingsEaten: 1 }] }),
    ]);
});

const saturdayToMonday = {
    dishId: 7, dish: 'Chili', slot: 'dinner', cookOn: '2026-12-19', days: ['2026-12-19', '2026-12-20', '2026-12-21'],
    entryIds: ['sat', 'sun', 'mon'], portions: 3.5,
    cook: [{ ingredientId: 1, ingredient: 'Rice', grams: 350 }, { ingredientId: 2, ingredient: 'Tofu', grams: 700 }],
};

describe('meal preps for Claude', () => {
    it('finds a prep that started before the asked days, with what to cook', async () => {
        expect(await mealPrepsIn(context, '2026-12-21', '2026-12-25')).toEqual([saturdayToMonday]);
        expect(await mealPrepsIn(context, '2026-12-23', '2026-12-25')).toEqual([]);
    });

    it('comes with get_week_plan', async () => {
        const plan = await getCheckedWeekPlan(context, { start: '2026-12-19', days: 7 }) as { mealPreps: unknown[] };
        expect(plan.mealPreps).toEqual([saturdayToMonday]);
    });
});

describe('set_meal_prep', () => {
    it('marks a meal cooked fresh, which starts a new cook there, and takes the mark off again', async () => {
        const result = await setMealPrep(context, { date: '2026-12-20', entryId: 'sun' }) as { freshlyCooked: boolean; mealPreps: { cookOn: string; days: string[] }[] };
        expect(result.freshlyCooked).toBe(true);
        expect(result.mealPreps.map(prep => [prep.cookOn, prep.days.length])).toEqual([['2026-12-20', 2]]);
        const day = (await readParts(context, DATA_KEYS.mealPlans)).get('2026-12-20') as Record<string, Record<string, unknown>[]>;
        expect(day.dinner?.[0]).toEqual({ entryId: 'sun', dishId: 7, servingsEaten: 1, freshlyCooked: true });
        expect(day.lunch).toEqual([{ entryId: 'kebab', oneOff: doener }]);

        const plan = await getCheckedWeekPlan(context, { start: '2026-12-20', days: 1 }) as { days: { meals: { dinner: Record<string, unknown>[] } }[] };
        expect(plan.days[0]?.meals.dinner[0]).toMatchObject({ entryId: 'sun', freshlyCooked: true });

        await setMealPrep(context, { date: '2026-12-20', entryId: 'sun', freshlyCooked: false });
        expect(await mealPrepsIn(context, '2026-12-19', '2026-12-21')).toEqual([saturdayToMonday]);
    });

    it('refuses an unknown meal, a one-off meal and a mark that is no boolean', async () => {
        await expect(setMealPrep(context, { date: '2026-12-20', entryId: 'nope' })).rejects.toThrow(ToolInputError);
        await expect(setMealPrep(context, { date: '2026-12-20', entryId: 'kebab' })).rejects.toThrow(ToolInputError);
        await expect(setMealPrep(context, { date: '2026-12-20', entryId: 'sun', freshlyCooked: 'yes' })).rejects.toThrow(ToolInputError);
    });
});
