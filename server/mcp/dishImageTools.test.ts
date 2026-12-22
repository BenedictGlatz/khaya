/**
 * @jest-environment node
 */
// Claude's tools for dish pictures (#288): read the style, set a checked picture, clear it.
import { sqliteD1 } from '../sqliteD1.test-helper';
import { ensureSchema } from '../schema';
import { pushRecords } from '../sync';
import type { SyncRecordIn } from '../sync';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';
import { clearDishImage, getDishImageStyle, setDishImage } from './dishImageTools';
import { listDishes } from './readTools';
import { ToolInputError } from './toolInput';
import { DATA_KEYS, readList } from './userRecords';
import type { ToolContext } from './userRecords';

const ME = 'me@example.org';
const NOW = 1_800_000_000_000;
const MUESLI = DISH_IMAGE_REFERENCES[0]?.svg ?? '';

const dish = { id: 7, name: 'Muesli', servings: 1, ingredients: [], totalCalories: 400, totalProtein: 12, totalCarbs: 60, totalFat: 8, totalPrice: 1, createdAt: '', updatedAt: '' };
const stored = (key: string, part: string, value: unknown): SyncRecordIn => ({ key, part, value: JSON.stringify(value), updatedAt: 1000 });

let context: ToolContext;

beforeEach(async () => {
    const db = sqliteD1();
    await ensureSchema(db);
    context = { db, user: ME, now: () => NOW };
    await pushRecords(db, ME, [stored(DATA_KEYS.dishes, '7', dish)]);
});

type StoredPictures = { id: number; image?: string | null; pendingImage?: string | null };
const storedPictures = async (): Promise<StoredPictures | undefined> =>
    ((await readList(context, DATA_KEYS.dishes)) as StoredPictures[]).find(entry => entry.id === 7);

describe('get_dish_image_style', () => {
    it('gives the rules, the palette with uses and the four references', async () => {
        const style = await getDishImageStyle() as { rules: string[]; palette: { color: string; use: string }[]; references: unknown[] };
        expect(style.rules.join(' ')).toContain('viewBox="0 0 48 48"');
        expect(style.palette).toContainEqual({ color: '#D9483B', use: expect.stringContaining('tomato') });
        expect(style.references).toHaveLength(4);
    });
});

describe('set_dish_image', () => {
    it('stores the picture rewritten as one that waits, keeping the old one until the user takes it (#290)', async () => {
        await pushRecords(context.db, ME, [{ ...stored(DATA_KEYS.dishes, '7', { ...dish, image: 'old' }), updatedAt: 2000 }]);
        const result = await setDishImage(context, { dishId: 7, svg: MUESLI }) as { saved: boolean; waitsForUser: boolean; svg: string };
        expect(result).toMatchObject({ saved: true, waitsForUser: true });
        expect(await storedPictures()).toMatchObject({ image: 'old', pendingImage: result.svg });
        const listed = await listDishes(context) as { dishes: { id: number }[] };
        expect(listed.dishes.find(entry => entry.id === 7)).toMatchObject({ hasImage: true, newImageWaiting: true });
    });

    it('returns the problems and stores nothing for a refused picture', async () => {
        const result = await setDishImage(context, { dishId: 7, svg: '<svg viewBox="0 0 48 48"><text>Hi</text></svg>' }) as { saved: boolean; errors: string[] };
        expect(result.saved).toBe(false);
        expect(result.errors.join(' ')).toContain('Text');
        expect((await storedPictures())?.pendingImage).toBeUndefined();
    });

    it('refuses a dish that does not exist', async () => {
        await expect(setDishImage(context, { dishId: 99, svg: MUESLI })).rejects.toThrow(ToolInputError);
    });
});

describe('clear_dish_image', () => {
    it('removes the picture and one that waits', async () => {
        await setDishImage(context, { dishId: 7, svg: MUESLI });
        expect(await clearDishImage(context, { dishId: 7 })).toMatchObject({ cleared: true });
        expect(await storedPictures()).toMatchObject({ image: null, pendingImage: null });
        const listed = await listDishes(context) as { dishes: { id: number; hasImage: boolean }[] };
        expect(listed.dishes.find(entry => entry.id === 7)?.hasImage).toBe(false);
    });
});
