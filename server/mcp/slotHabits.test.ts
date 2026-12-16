/**
 * @jest-environment node
 */
// In which meals each dish is usually planned, learned from the planner (#234).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { listDishes } from './readTools';
import { dishHabits } from './slotHabits';
import { DATA_KEYS } from './userRecords';

const ME = 'me@example.org';
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };
const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

describe('dishHabits', () => {
    it('counts each dish per meal, snack slots together, and keeps the latest day', () => {
        const habits = dishHabits(new Map<string, unknown>([
            ['2026-12-14', { breakfast: [{ entryId: 'a', dishId: 1 }], dinner: [{ entryId: 'b', dishId: 2 }] }],
            ['2026-12-15', { breakfast: [1], snack1: [{ entryId: 'c', dishId: 1 }], lunch: [{ entryId: 'd', oneOff: doener }] }],
            ['2026-12-16', { snack2: [{ entryId: 'e', dishId: 1 }], dinner: [{ entryId: 'f', dishId: 2 }, { entryId: 'g', dishId: 2 }] }],
        ]));
        expect(habits.get(1)).toEqual({ usualSlots: { breakfast: 2, snack: 2 }, lastPlanned: '2026-12-16' });
        expect(habits.get(2)).toEqual({ usualSlots: { dinner: 3 }, lastPlanned: '2026-12-16' });
        expect(habits.size).toBe(2);
    });
});

describe('list_dishes with habits', () => {
    it('tells for each dish how it is usually planned around today, and null for one not planned lately', async () => {
        const db = sqliteD1();
        await ensureSchema(db);
        const context = { db, user: ME, now: () => Date.parse('2026-12-16T12:00:00Z') };
        const dish = (id: number, name: string) => ({ id, name, servings: 1, totalCalories: 400, totalProtein: 20, totalCarbs: 50, totalFat: 10, ingredients: [] });
        await pushRecords(db, ME, [
            stored(DATA_KEYS.dishes, '1', dish(1, 'Muesli')),
            stored(DATA_KEYS.dishes, '2', dish(2, 'Chili')),
            stored(DATA_KEYS.mealPlans, '2026-12-10', { breakfast: [1] }),
            stored(DATA_KEYS.mealPlans, '2026-12-20', { breakfast: [1] }),
            // Too long ago (more than 8 weeks) and too far ahead (more than 2 weeks): not counted.
            stored(DATA_KEYS.mealPlans, '2026-10-01', { dinner: [2] }),
            stored(DATA_KEYS.mealPlans, '2027-01-15', { dinner: [2] }),
        ]);
        const { dishes } = await listDishes(context) as { dishes: { name: string; usualSlots: unknown; lastPlanned: unknown }[] };
        expect(dishes.map(({ name, usualSlots, lastPlanned }) => ({ name, usualSlots, lastPlanned }))).toEqual([
            { name: 'Muesli', usualSlots: { breakfast: 2 }, lastPlanned: '2026-12-20' },
            { name: 'Chili', usualSlots: null, lastPlanned: null },
        ]);
    });
});
