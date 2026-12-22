// Dish pictures on the web backend (#288): stored only as checked and
// rewritten, kept by an update that leaves them out, and carried by a backup.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DISH_IMAGE_REFERENCES, validateDishImage } from '@core/dishImage';
import { STORAGE_KEYS } from './keys';
import { getDishByIdFromDB, loadAllDishesFromDB, saveDishToDB, updateDishInDB } from './dishes';
import { exportAllDataFromDB, importAllDataToDB } from './maintenance';

const SHAKE = DISH_IMAGE_REFERENCES[3]?.svg ?? '';
const storedShake = (): string => {
    const check = validateDishImage(SHAKE);
    if (!check.ok) throw new Error('reference refused');
    return check.svg;
};

// Saves a shake with the picture given and returns its id.
const saveShake = async (image?: string | null): Promise<number> => {
    const result = await saveDishToDB({ name: 'Shake', ingredients: [], image });
    if (!result.success || result.id === undefined) throw new Error('not saved');
    return result.id;
};

beforeEach(async () => {
    await AsyncStorage.clear();
});

describe('web dish pictures', () => {
    it('stores a picture rewritten, and none for a dish saved without one', async () => {
        const withPicture = await saveShake(SHAKE);
        const without = await saveShake();
        expect((await getDishByIdFromDB(withPicture))?.image).toBe(storedShake());
        expect((await getDishByIdFromDB(without))?.image).toBeNull();
    });

    it('stores none instead of a picture the validator refuses', async () => {
        const id = await saveShake('<svg viewBox="0 0 48 48"><text>Hi</text></svg>');
        expect((await getDishByIdFromDB(id))?.image).toBeNull();
    });

    it('keeps the picture on an update that leaves it out, and removes it on null', async () => {
        const id = await saveShake(SHAKE);
        await updateDishInDB(id, { name: 'Strawberry shake', ingredients: [] });
        expect((await getDishByIdFromDB(id))?.image).toBe(storedShake());
        await updateDishInDB(id, { name: 'Strawberry shake', ingredients: [], image: null });
        expect((await getDishByIdFromDB(id))?.image).toBeNull();
    });

    it('reads dishes stored before pictures existed as having none', async () => {
        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify([{ id: 1, name: 'Old', servings: 1, ingredients: [] }]));
        expect((await loadAllDishesFromDB())[0]?.image).toBeNull();
    });

    it('carries the picture through a backup and its restore', async () => {
        const id = await saveShake(SHAKE);
        const backup = await exportAllDataFromDB();
        if (!backup) throw new Error('no backup');
        await AsyncStorage.clear();
        expect(await importAllDataToDB(backup)).toBe(true);
        expect((await getDishByIdFromDB(id))?.image).toBe(storedShake());
    });
});

// The meal a dish is filed under (#341) follows the picture's rules.
describe('web dish meal kind', () => {
    it('stores the meal kind, keeps it when left out, clears it on null, and reads old dishes as having none', async () => {
        const saved = await saveDishToDB({ name: 'Porridge', ingredients: [], mealKind: 'breakfast' });
        if (!saved.success || saved.id === undefined) throw new Error('not saved');
        expect((await getDishByIdFromDB(saved.id))?.mealKind).toBe('breakfast');
        await updateDishInDB(saved.id, { name: 'Oat porridge', ingredients: [] });
        expect((await getDishByIdFromDB(saved.id))?.mealKind).toBe('breakfast');
        await updateDishInDB(saved.id, { name: 'Oat porridge', ingredients: [], mealKind: null });
        expect((await getDishByIdFromDB(saved.id))?.mealKind).toBeNull();

        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify([{ id: 1, name: 'Old', servings: 1, ingredients: [] }]));
        expect((await loadAllDishesFromDB())[0]?.mealKind).toBeNull();
    });
});

// A new picture waits beside the old one until the user takes it (#290).
describe('web waiting dish picture', () => {
    it('is stored as checked, kept when left out, and dropped on null', async () => {
        const saved = await saveDishToDB({ name: 'Shake', ingredients: [], pendingImage: SHAKE });
        if (!saved.success || saved.id === undefined) throw new Error('not saved');
        const id = saved.id;
        expect((await getDishByIdFromDB(id))?.pendingImage).toBe(storedShake());
        await updateDishInDB(id, { name: 'Shake', ingredients: [] });
        expect((await getDishByIdFromDB(id))?.pendingImage).toBe(storedShake());
        await updateDishInDB(id, { name: 'Shake', ingredients: [], image: SHAKE, pendingImage: null });
        expect(await getDishByIdFromDB(id)).toMatchObject({ image: storedShake(), pendingImage: null });
    });
});
