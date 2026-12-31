/**
 * @jest-environment node
 */
// Claude's estimates of vitamins and minerals (#528, ADR 0076).
import type { Micronutrients } from '@core/calculations';
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import { updateIngredient } from './editTools';
import { setIngredientMicronutrients } from './micronutrientTools';
import { listIngredients } from './readTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;

const item = (id: number, name: string, micronutrients?: Micronutrients) => ({
    id, name, caloriesPer100g: 100, proteinPer100g: 1, carbsPer100g: 1, fatPer100g: 1, gramsPerPackage: 500, pricePerPackage: 1, pricePerKg: 2,
    storeSection: null, micronutrients,
});

let context: ToolContext;

// Lentils with typed iron and estimated zinc, rice with nothing.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    const lentils = item(1, 'Lentils', { iron: { amount: 7, origin: 'typed' }, zinc: { amount: 3, origin: 'estimate' } });
    await pushRecords(db, ME, [lentils, item(2, 'Rice')].map(value => (
        { key: DATA_KEYS.ingredients, part: String(value.id), value: JSON.stringify(value), updatedAt: 1000 }
    )));
});

const stored = async (id: number): Promise<Micronutrients | undefined> => {
    const { ingredients } = (await listIngredients(context, { includeMicronutrients: true })) as { ingredients: { id: number; micronutrientsPer100g: Micronutrients }[] };
    return ingredients.find(entry => entry.id === id)?.micronutrientsPer100g;
};

describe('list_ingredients', () => {
    it('returns vitamins and minerals only when asked', async () => {
        const plain = (await listIngredients(context)) as { ingredients: object[] };
        expect(plain.ingredients[0]).not.toHaveProperty('micronutrientsPer100g');
        expect(await stored(1)).toEqual({ iron: { amount: 7, origin: 'typed' }, zinc: { amount: 3, origin: 'estimate' } });
        expect(await stored(2)).toEqual({});
    });
});

describe('set_ingredient_micronutrients', () => {
    it('stores estimates, keeps typed values and says so', async () => {
        const result = await setIngredientMicronutrients(context, {
            ingredients: [{ id: 1, values: { iron: 6, zinc: 4 } }, { id: 2, values: { magnesium: 35 } }],
        });
        expect(result).toEqual({ changed: 2, keptTyped: [{ id: 1, name: 'Lentils', nutrients: ['iron'] }] });
        expect(await stored(1)).toEqual({ iron: { amount: 7, origin: 'typed' }, zinc: { amount: 4, origin: 'estimate' } });
        expect(await stored(2)).toEqual({ magnesium: { amount: 35, origin: 'estimate' } });
    });

    it('replaces a typed value only when told to, and takes an estimate away with null', async () => {
        await setIngredientMicronutrients(context, { ingredients: [{ id: 1, values: { iron: 6, zinc: null } }], replaceTyped: true });
        expect(await stored(1)).toEqual({ iron: { amount: 6, origin: 'estimate' } });
    });

    it('refuses unknown ingredients, unknown nutrients and impossible amounts, changing nothing', async () => {
        const call = (id: number, values: unknown) => setIngredientMicronutrients(context, { ingredients: [{ id: 2, values: { iron: 1 } }, { id, values }] });
        await expect(call(9, { iron: 1 })).rejects.toThrow(/id 9/);
        await expect(call(1, { gold: 1 })).rejects.toThrow(/"gold"/);
        await expect(call(1, { iron: -1 })).rejects.toThrow(ToolInputError);
        await expect(call(1, { iron: 100_001 })).rejects.toThrow(ToolInputError);
        await expect(call(1, 'iron')).rejects.toThrow(ToolInputError);
        expect(await stored(2)).toEqual({});
    });

    it('survives update_ingredient', async () => {
        await updateIngredient(context, { id: 1, name: 'Red lentils' });
        expect(await stored(1)).toEqual({ iron: { amount: 7, origin: 'typed' }, zinc: { amount: 3, origin: 'estimate' } });
    });
});
