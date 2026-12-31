// Vitamins and minerals of an ingredient on the native backend (#528, ADR 0076), against a real
// in-memory SQLite. The web backend's test takes the same steps.
import type { IngredientInput } from '../types';
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import type * as Ingredients from './ingredients';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));

// Loaded per test, after the database for it exists.
const load = () => ({
    ingredients: jest.requireActual<typeof Ingredients>('./ingredients'),
});

const lentils: IngredientInput = {
    name: 'Lentils', gramsPerPackage: 500, caloriesPer100g: 350, proteinPer100g: 24, carbsPer100g: 50, fatPer100g: 1, pricePerPackage: 2,
};

beforeEach(() => {
    jest.resetModules();
    mockDatabase = sqliteExpo();
});

describe('native vitamins and minerals of an ingredient', () => {
    it('stores them, keeps them when an update leaves them out, and clears them with an empty set', async () => {
        const { ingredients } = load();
        const saved = await ingredients.saveIngredientToDB({ ...lentils, micronutrients: { iron: { amount: 6, origin: 'estimate' } } });
        if (!saved.success) throw new Error('saving the ingredient failed');
        const stored = async () => (await ingredients.getIngredientByIdFromDB(saved.id))?.micronutrients;

        await ingredients.updateIngredientInDB(saved.id, { ...lentils, name: 'Red lentils' });
        expect(await stored()).toEqual({ iron: { amount: 6, origin: 'estimate' } });
        await ingredients.updateIngredientInDB(saved.id, { ...lentils, micronutrients: {} });
        expect(await stored()).toEqual({});
    });

    it('has none for an ingredient saved without', async () => {
        const { ingredients } = load();
        await ingredients.saveIngredientToDB(lentils);
        expect((await ingredients.loadAllIngredientsFromDB())[0]?.micronutrients).toBeUndefined();
    });

    it('adds the column to a database from before', async () => {
        mockDatabase.sqlite.exec(`
            CREATE TABLE ingredients (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, grams_per_package REAL NOT NULL,
                grams_in_stock REAL DEFAULT 0, calories_per_100g REAL NOT NULL, protein_per_100g REAL NOT NULL, carbs_per_100g REAL NOT NULL,
                fat_per_100g REAL NOT NULL, price_per_package REAL NOT NULL, price_per_kg REAL, store_section TEXT,
                created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
            INSERT INTO ingredients VALUES (1, 'Old rice', 1000, 0, 350, 7, 78, 1, 2, 2, NULL, '', '');
        `);
        const { ingredients } = load();
        expect((await ingredients.loadAllIngredientsFromDB())[0]).toMatchObject({ name: 'Old rice' });
        await ingredients.updateIngredientInDB(1, { ...lentils, micronutrients: { zinc: { amount: 1.2, origin: 'typed' } } });
        expect((await ingredients.getIngredientByIdFromDB(1))?.micronutrients).toEqual({ zinc: { amount: 1.2, origin: 'typed' } });
    });
});
