/**
 * @jest-environment node
 */
// Claude's tools for store sections: list them, file ingredients, rename, add, reorder and remove (#207).
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { SECTION_NAMES_KEY, listStoreSections, setIngredientSections, updateStoreSections } from './sectionTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, WHOLE_ENTRY, readList, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;

const item = (id: number, name: string, storeSection: string | null) => ({
    id, name, caloriesPer100g: 100, proteinPer100g: 1, carbsPer100g: 1, fatPer100g: 1, pricePerKg: 1, storeSection,
});
const stored = (key: string, part: string, value: unknown): SyncRecordIn =>
    ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

// Produce 1 (apples), Bakery 2 (bread), Dairy 3 (milk); salt in no section.
beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [
        stored(SECTION_NAMES_KEY, WHOLE_ENTRY, { 1: 'Produce', 2: 'Bakery', 3: 'Dairy' }),
        stored(DATA_KEYS.ingredients, '1', item(1, 'Apples', '1')),
        stored(DATA_KEYS.ingredients, '2', item(2, 'Bread', '2')),
        stored(DATA_KEYS.ingredients, '3', item(3, 'Milk', '3')),
        stored(DATA_KEYS.ingredients, '4', item(4, 'Salt', null)),
    ]);
});

const sectionsOf = async (): Promise<Record<string, string | null>> => {
    const items = (await readList(context, DATA_KEYS.ingredients)) as { name: string; storeSection: string | null }[];
    return Object.fromEntries(items.map(entry => [entry.name, entry.storeSection]));
};
const savedNames = async (): Promise<unknown> => (await readParts(context, SECTION_NAMES_KEY)).get(WHOLE_ENTRY);

describe('list_store_sections', () => {
    it('lists the sections in order with their ingredients, and the unsorted ones', async () => {
        expect(await listStoreSections(context)).toEqual({
            sections: [
                { section: 1, name: 'Produce', ingredients: [{ id: 1, name: 'Apples' }] },
                { section: 2, name: 'Bakery', ingredients: [{ id: 2, name: 'Bread' }] },
                { section: 3, name: 'Dairy', ingredients: [{ id: 3, name: 'Milk' }] },
            ],
            unsorted: [{ id: 4, name: 'Salt' }],
        });
    });

    it('shows the five sections the app starts with when none were named', async () => {
        const fresh = { ...context, user: 'new@example.org' };
        const { sections } = (await listStoreSections(fresh)) as { sections: { name: string }[] };
        expect(sections.map(section => section.name)).toEqual(['Section 1', 'Section 2', 'Section 3', 'Section 4', 'Section 5']);
    });
});

describe('set_ingredient_sections', () => {
    it('files ingredients under sections and takes one out of all', async () => {
        const result = await setIngredientSections(context, {
            assignments: [{ ingredientId: 4, section: 2 }, { ingredientId: 1, section: 0 }, { ingredientId: 3, section: 3 }],
        });
        expect(result).toEqual({ changed: 2 });
        expect(await sectionsOf()).toEqual({ Apples: null, Bread: '2', Milk: '3', Salt: '2' });
    });

    it('refuses an unknown ingredient or section', async () => {
        await expect(setIngredientSections(context, { assignments: [{ ingredientId: 99, section: 1 }] })).rejects.toThrow(ToolInputError);
        await expect(setIngredientSections(context, { assignments: [{ ingredientId: 1, section: 9 }] })).rejects.toThrow(/no section 9/);
        expect(await sectionsOf()).toEqual({ Apples: '1', Bread: '2', Milk: '3', Salt: null });
    });
});

describe('update_store_sections', () => {
    it('reorders and renames, and the ingredients follow their section', async () => {
        const result = await updateStoreSections(context, {
            sections: [{ section: 3, name: 'Dairy & eggs' }, { section: 1, name: 'Produce' }, { section: 2, name: 'Bakery' }],
        });
        expect(await savedNames()).toEqual({ 1: 'Dairy & eggs', 2: 'Produce', 3: 'Bakery' });
        expect(await sectionsOf()).toEqual({ Apples: '2', Bread: '3', Milk: '1', Salt: null });
        expect(result).toMatchObject({ ingredientsMoved: 3, ingredientsNowUnsorted: 0 });
    });

    it('adds a new section and removes one left out, whose ingredients end up in none', async () => {
        const result = await updateStoreSections(context, {
            sections: [{ section: 1, name: 'Produce' }, { name: 'Frozen' }, { section: 3, name: 'Dairy' }],
        });
        expect(await savedNames()).toEqual({ 1: 'Produce', 2: 'Frozen', 3: 'Dairy' });
        expect(await sectionsOf()).toEqual({ Apples: '1', Bread: null, Milk: '3', Salt: null });
        expect(result).toMatchObject({ ingredientsMoved: 0, ingredientsNowUnsorted: 1 });
    });

    it('refuses a section that does not exist or is given twice, and changes nothing', async () => {
        await expect(updateStoreSections(context, { sections: [{ section: 8, name: 'X' }] })).rejects.toThrow(/no section 8/);
        await expect(updateStoreSections(context, {
            sections: [{ section: 1, name: 'A' }, { section: 1, name: 'B' }],
        })).rejects.toThrow(/twice/);
        expect(await savedNames()).toEqual({ 1: 'Produce', 2: 'Bakery', 3: 'Dairy' });
    });
});
