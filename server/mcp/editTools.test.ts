/**
 * @jest-environment node
 */
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { deleteIngredients, deletePreset, updateDish, updateIngredient } from './editTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readList, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;

const skyr = { id: 1, name: 'Skyr', caloriesPer100g: 70, proteinPer100g: 10, carbsPer100g: 4, fatPer100g: 0.2, gramsPerPackage: 500, pricePerPackage: 1.5, pricePerKg: 3 };
const oats = { id: 2, name: 'Oats', caloriesPer100g: 370, proteinPer100g: 13, carbsPer100g: 60, fatPer100g: 7, gramsPerPackage: 1000, pricePerPackage: 2, pricePerKg: 2 };
// Skyr bowl: 200 g skyr + 50 g oats = 140 + 185 = 325 kcal.
const bowl = { id: 10, name: 'Skyr bowl', servings: 1, totalCalories: 325, totalProtein: 26.5, totalCarbs: 38, totalFat: 3.9, totalPrice: 0.7, ingredients: [{ ingredientId: 1, grams: 200 }, { ingredientId: 2, grams: 50 }] };
const porridge = { id: 11, name: 'Porridge', servings: 2, totalCalories: 740, totalProtein: 26, totalCarbs: 120, totalFat: 14, totalPrice: 0.4, ingredients: [{ ingredientId: 2, grams: 200 }] };

const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(DATA_KEYS.ingredients, '1', skyr),
        stored(DATA_KEYS.ingredients, '2', oats),
        stored(DATA_KEYS.dishes, '10', bowl),
        stored(DATA_KEYS.dishes, '11', porridge),
        stored(DATA_KEYS.weekPresets, 'p1', { id: 'p1', name: 'Cut week', createdAt: '', days: { 0: { breakfast: [10] } } }),
    ]);
});

const storedDish = async (id: number): Promise<Record<string, unknown>> =>
    (await readParts(context, DATA_KEYS.dishes)).get(String(id)) as Record<string, unknown>;

describe('update_ingredient', () => {
    it('corrects the values given, keeps the rest, and works out the totals of the dishes using it', async () => {
        const result = await updateIngredient(context, { id: 1, calories: 63, protein: 11 });
        expect(result).toEqual({
            id: 1, name: 'Skyr', per100g: { calories: 63, protein: 11, carbs: 4, fat: 0.2 }, dishesRecalculated: ['Skyr bowl'],
        });

        const ingredient = (await readParts(context, DATA_KEYS.ingredients)).get('1');
        expect(ingredient).toMatchObject({ caloriesPer100g: 63, proteinPer100g: 11, gramsPerPackage: 500, pricePerKg: 3, updatedAt: new Date(NOW).toISOString() });
        // 200 g at 63 kcal + 50 g oats at 370 kcal.
        expect((await storedDish(10)).totalCalories).toBeCloseTo(126 + 185);
        expect((await storedDish(10)).totalProtein).toBeCloseTo(22 + 6.5);
        // The porridge holds no skyr and is left as it was.
        expect((await storedDish(11)).totalCalories).toBe(740);
    });

    it('works the price per kg out again, and refuses an unknown id or a name in use', async () => {
        await updateIngredient(context, { id: 1, gramsPerPackage: 1000, pricePerPackage: 2.5 });
        expect((await readParts(context, DATA_KEYS.ingredients)).get('1')).toMatchObject({ pricePerKg: 2.5 });
        await expect(updateIngredient(context, { id: 9, calories: 1 })).rejects.toThrow('No ingredient has the id 9');
        await expect(updateIngredient(context, { id: 1, name: 'oats' })).rejects.toThrow('already named "Oats"');
        await expect(updateIngredient(context, { id: 1, fat: 120 })).rejects.toThrow(ToolInputError);
    });
});

describe('update_dish', () => {
    it('renames and changes portions, keeping the ingredients', async () => {
        const result = await updateDish(context, { id: 11, name: 'Big porridge', servings: 3 });
        expect(result).toEqual({ id: 11, name: 'Big porridge', servings: 3, totalCalories: 740, totalProtein: 26 });
        expect(await storedDish(11)).toMatchObject({ name: 'Big porridge', servings: 3, ingredients: [{ ingredientId: 2, grams: 200 }] });
    });

    it('replaces the ingredient list and works the totals out from it', async () => {
        await updateDish(context, { id: 10, ingredients: [{ ingredientId: 1, grams: 300 }] });
        expect(await storedDish(10)).toMatchObject({ name: 'Skyr bowl', ingredients: [{ ingredientId: 1, grams: 300 }], totalCalories: 210 });
        await expect(updateDish(context, { id: 10, ingredients: [{ ingredientId: 7, grams: 1 }] })).rejects.toThrow('No ingredient has the id 7');
        await expect(updateDish(context, { id: 99 })).rejects.toThrow('No dish has the id 99');
    });
});

describe('delete_ingredients', () => {
    it('deletes ingredients no dish uses, on every device', async () => {
        await pushRecords(context.db, ME, [
            stored(DATA_KEYS.ingredients, '3', { ...skyr, id: 3, name: 'Old skyr' }),
            stored(DATA_KEYS.ingredients, '4', { ...oats, id: 4, name: 'Spare oats' }),
        ]);
        expect(await deleteIngredients(context, { ids: [3, 4] })).toEqual({ deleted: ['Old skyr', 'Spare oats'] });
        const names = ((await readList(context, DATA_KEYS.ingredients)) as { name: string }[]).map(item => item.name);
        expect(names).toEqual(['Skyr', 'Oats']);
    });

    it('deletes nothing while a dish uses one of them, and names the dishes', async () => {
        await pushRecords(context.db, ME, [stored(DATA_KEYS.ingredients, '3', { ...skyr, id: 3, name: 'Old skyr' })]);
        await expect(deleteIngredients(context, { ids: [3, 2] }))
            .rejects.toThrow('Nothing was deleted: Oats is used by Skyr bowl (id 10), Porridge (id 11)');
        expect(await readList(context, DATA_KEYS.ingredients)).toHaveLength(3);
    });

    it('refuses an unknown id or an empty list', async () => {
        await expect(deleteIngredients(context, { ids: [99] })).rejects.toThrow('No ingredient has the id 99');
        await expect(deleteIngredients(context, { ids: [] })).rejects.toThrow(ToolInputError);
        await expect(deleteIngredients(context, { ids: ['1'] })).rejects.toThrow(ToolInputError);
    });
});

describe('delete_preset', () => {
    it('removes the preset on every device, and refuses an unknown one', async () => {
        expect(await deletePreset(context, { presetId: 'p1' })).toEqual({ deleted: 'Cut week' });
        expect(await readList(context, DATA_KEYS.weekPresets)).toEqual([]);
        await expect(deletePreset(context, { presetId: 'p1' })).rejects.toThrow('No preset has the id p1');
    });
});
