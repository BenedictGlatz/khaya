/**
 * @jest-environment node
 */
// Claude reads the shopping list (#220), worked out as the cart does.
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { SECTION_NAMES_KEY } from './sectionTools';
import { getShoppingList } from './shoppingTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, WHOLE_ENTRY } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const TODAY = '2026-12-16';

const ingredient = (id: number, name: string, extra: Record<string, unknown>) => ({
    id, name, caloriesPer100g: 100, proteinPer100g: 1, carbsPer100g: 1, fatPer100g: 1,
    gramsPerPackage: 500, pricePerPackage: 1.99, pricePerKg: 3.98, gramsInStock: 0, storeSection: null, ...extra,
});
const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });
const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };

let context: ToolContext;

// Pasta 400 g per pot (Dry goods, 2nd in the store), sauce 300 g (no section), cheese 50 g (Dairy, 1st; 1 kg in stock).
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => Date.parse(`${TODAY}T12:00:00Z`) };
    await pushRecords(db, ME, [
        stored(SECTION_NAMES_KEY, WHOLE_ENTRY, { 1: 'Dairy', 2: 'Dry goods' }),
        stored(DATA_KEYS.ingredients, '1', ingredient(1, 'Pasta', { storeSection: '2' })),
        stored(DATA_KEYS.ingredients, '2', ingredient(2, 'Sauce', { gramsPerPackage: 400, pricePerPackage: 2.5 })),
        stored(DATA_KEYS.ingredients, '3', ingredient(3, 'Cheese', { storeSection: '1', gramsInStock: 1000 })),
        stored(DATA_KEYS.dishes, '7', {
            id: 7, name: 'Pasta', servings: 2, totalCalories: 1000, totalProtein: 40, totalCarbs: 150, totalFat: 20, totalPrice: 3,
            ingredients: [{ ingredientId: 1, grams: 400 }, { ingredientId: 2, grams: 300 }, { ingredientId: 3, grams: 50 }],
        }),
        // Today: both portions of the pot and a one-off meal; in two days both portions with only 50 g pasta each.
        stored(DATA_KEYS.mealPlans, TODAY, { lunch: [{ entryId: 'a', dishId: 7, servingsEaten: 2 }, { entryId: 'b', oneOff: doener }] }),
        stored(DATA_KEYS.mealPlans, '2026-12-18', { dinner: [{ entryId: 'c', dishId: 7, servingsEaten: 2, tuning: { 1: 50 } }] }),
        // Outside the default week.
        stored(DATA_KEYS.mealPlans, '2026-12-30', { dinner: [7] }),
    ]);
});

describe('get_shopping_list', () => {
    it('lists what to buy for the coming week by section, as the cart works it out', async () => {
        expect(await getShoppingList(context, {})).toEqual({
            from: TODAY,
            to: '2026-12-22',
            sections: [
                {
                    section: 2, name: 'Dry goods',
                    // 400 g + 100 g tuned (50 g per portion, 2 portions) = 500 g: one package.
                    items: [{ ingredientId: 1, name: 'Pasta', packages: 1, gramsPerPackage: 500, gramsNeeded: 500, gramsPlanned: 500, gramsInStock: 0, cost: 1.99 }],
                },
                {
                    section: null, name: null,
                    // 2 × 300 g = 600 g: two packages of 400 g.
                    items: [{ ingredientId: 2, name: 'Sauce', packages: 2, gramsPerPackage: 400, gramsNeeded: 600, gramsPlanned: 600, gramsInStock: 0, cost: 5 }],
                },
            ],
            totalCost: 6.99,
            coveredByStock: ['Cheese'],
        });
    });

    it('takes another range of days, and refuses a range that is too long', async () => {
        const result = await getShoppingList(context, { from: '2026-12-30', days: 1 }) as { to: string; totalCost: number };
        expect(result.to).toBe('2026-12-30');
        // One portion: pasta 200 g (1 package) and sauce 150 g (1 package).
        expect(result.totalCost).toBe(4.49);
        await expect(getShoppingList(context, { days: 60 })).rejects.toThrow(ToolInputError);
    });

    it('buys one recipe for a two-portion dish planned with one portion on two days (#241)', async () => {
        await pushRecords(context.db, ME, [
            stored(DATA_KEYS.mealPlans, '2027-01-02', { dinner: [{ entryId: 'x', dishId: 7, servingsEaten: 1 }] }),
            stored(DATA_KEYS.mealPlans, '2027-01-03', { dinner: [{ entryId: 'y', dishId: 7, servingsEaten: 1 }] }),
        ]);
        const result = await getShoppingList(context, { from: '2027-01-02', days: 2 }) as { sections: { items: { name: string; gramsPlanned: number }[] }[] };
        const planned = result.sections.flatMap(section => section.items).map(item => [item.name, item.gramsPlanned]);
        expect(planned).toEqual([['Pasta', 400], ['Sauce', 300]]);
    });

    it('is empty when nothing is planned', async () => {
        expect(await getShoppingList(context, { from: '2027-01-10' })).toMatchObject({ sections: [], totalCost: 0, coveredByStock: [] });
    });
});
