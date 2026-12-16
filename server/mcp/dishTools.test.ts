/**
 * @jest-environment node
 */
// Claude deletes dishes (#219): never leaving planned meals or presets pointing at nothing.
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { deleteDishes } from './dishTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readList, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const TODAY = '2026-12-16';
const YESTERDAY = '2026-12-15';
const TOMORROW = '2026-12-17';

const dish = (id: number, name: string) => ({
    id, name, servings: 1, totalCalories: 500, totalProtein: 30, totalCarbs: 50, totalFat: 15, totalPrice: 2, ingredients: [],
});
const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

let context: ToolContext;

// Chili (1) is planned yesterday and tomorrow and is in a preset; Curry (2) is in the preset only; Soup (3) nowhere.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => Date.parse(`${TODAY}T12:00:00Z`) };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.dishes, '1', dish(1, 'Chili')),
        stored(DATA_KEYS.dishes, '2', dish(2, 'Curry')),
        stored(DATA_KEYS.dishes, '3', dish(3, 'Soup')),
        stored(DATA_KEYS.mealPlans, YESTERDAY, { lunch: [{ entryId: 'a', dishId: 1 }] }),
        stored(DATA_KEYS.mealPlans, TOMORROW, {
            lunch: [{ entryId: 'b', dishId: 1 }, { entryId: 'c', oneOff: doener }],
            dinner: [{ entryId: 'd', dishId: 1, servingsEaten: 2 }],
        }),
        stored(DATA_KEYS.weekPresets, 'p1', { id: 'p1', name: 'Cut week', createdAt: '', days: { 0: { lunch: [1, { dishId: 2, servingsEaten: 2 }] }, 1: { dinner: [2] } } }),
    ]);
});

const dishNames = async (): Promise<string[]> =>
    ((await readList(context, DATA_KEYS.dishes)) as { name: string }[]).map(item => item.name);

describe('delete_dishes', () => {
    it('deletes a dish no plan or preset uses', async () => {
        expect(await deleteDishes(context, { ids: [3] })).toEqual({ deleted: ['Soup'], removedPlannedMeals: 0, changedPresets: [] });
        expect(await dishNames()).toEqual(['Chili', 'Curry']);
    });

    it('deletes nothing while a dish is planned from today on or in a preset, and names where', async () => {
        await expect(deleteDishes(context, { ids: [1, 3] }))
            .rejects.toThrow(`Nothing was deleted: these dishes are planned on ${TOMORROW} and in the presets "Cut week"`);
        await expect(deleteDishes(context, { ids: [2] })).rejects.toThrow('in the presets "Cut week"');
        expect(await dishNames()).toEqual(['Chili', 'Curry', 'Soup']);
    });

    it('takes the meals out of the planner from today on and out of the presets when asked', async () => {
        const result = await deleteDishes(context, { ids: [1, 2], removeFromPlans: true, today: TODAY });
        expect(result).toEqual({ deleted: ['Chili', 'Curry'], removedPlannedMeals: 2, changedPresets: ['Cut week'] });
        expect(await dishNames()).toEqual(['Soup']);

        const plans = await readParts(context, DATA_KEYS.mealPlans);
        // Tomorrow keeps its one-off meal; the emptied dinner slot is gone.
        expect(plans.get(TOMORROW)).toEqual({ lunch: [{ entryId: 'c', oneOff: doener }] });
        // Yesterday stays as it was.
        expect(plans.get(YESTERDAY)).toEqual({ lunch: [{ entryId: 'a', dishId: 1 }] });
        // The preset keeps its name, with no days left.
        expect(await readList(context, DATA_KEYS.weekPresets)).toEqual([{ id: 'p1', name: 'Cut week', createdAt: '', days: {} }]);
    });

    it('removes a day that held only the deleted dish', async () => {
        await pushRecords(context.db, ME, [stored(DATA_KEYS.mealPlans, TODAY, { breakfast: [1] })]);
        await deleteDishes(context, { ids: [1], removeFromPlans: true });
        expect((await readParts(context, DATA_KEYS.mealPlans)).has(TODAY)).toBe(false);
    });

    it('refuses an unknown id or a list that is not ids', async () => {
        await expect(deleteDishes(context, { ids: [99] })).rejects.toThrow('No dish has the id 99');
        await expect(deleteDishes(context, { ids: [] })).rejects.toThrow(ToolInputError);
        await expect(deleteDishes(context, { ids: [1.5] })).rejects.toThrow(ToolInputError);
    });
});
