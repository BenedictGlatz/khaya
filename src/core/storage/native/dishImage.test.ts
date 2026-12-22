// Dish pictures on the native backend (#288), against a real in-memory SQLite:
// the column added to an old database, pictures stored only as checked, kept by
// an update that leaves them out, and carried by a backup.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import type * as Connection from './connection';
import type * as Dishes from './dishes';
import type * as Maintenance from './maintenance';
import { DISH_IMAGE_REFERENCES, validateDishImage } from '@core/dishImage';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));

const load = () => ({
    connection: jest.requireActual<typeof Connection>('./connection'),
    dishes: jest.requireActual<typeof Dishes>('./dishes'),
    maintenance: jest.requireActual<typeof Maintenance>('./maintenance'),
});

const SHAKE = DISH_IMAGE_REFERENCES[3]?.svg ?? '';
const storedShake = (): string => {
    const check = validateDishImage(SHAKE);
    if (!check.ok) throw new Error('reference refused');
    return check.svg;
};

// The id of a dish just saved, failing the test when saving failed.
const idOf = (result: { success: boolean; id?: number }): number => {
    if (!result.success || result.id === undefined) throw new Error('not saved');
    return result.id;
};

beforeEach(() => {
    jest.resetModules();
    mockDatabase = sqliteExpo();
});

describe('native dish pictures', () => {
    it('adds the picture column to a database from before it existed', async () => {
        mockDatabase.sqlite.exec(`CREATE TABLE dishes (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, servings INTEGER DEFAULT 1,
            total_calories REAL DEFAULT 0, total_protein REAL DEFAULT 0, total_carbs REAL DEFAULT 0, total_fat REAL DEFAULT 0,
            total_price REAL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
            INSERT INTO dishes (id, name, created_at, updated_at) VALUES (1, 'Old', '', '');`);
        const { connection, dishes } = load();
        await connection.getDatabase();
        expect((await dishes.getDishByIdFromDB(1))?.image).toBeNull();
    });

    it('stores a picture rewritten, keeps it on an update that leaves it out, and removes it on null', async () => {
        const { connection, dishes } = load();
        await connection.getDatabase();
        const saved = await dishes.saveDishToDB({ name: 'Shake', ingredients: [], image: SHAKE });
        const id = idOf(saved);
        expect((await dishes.getDishByIdFromDB(id))?.image).toBe(storedShake());

        await dishes.updateDishInDB(id, { name: 'Strawberry shake', ingredients: [] });
        expect((await dishes.getDishByIdFromDB(id))?.image).toBe(storedShake());
        await dishes.updateDishInDB(id, { name: 'Strawberry shake', ingredients: [], image: null });
        expect((await dishes.getDishByIdFromDB(id))?.image).toBeNull();
    });

    it('stores none instead of a refused picture', async () => {
        const { connection, dishes } = load();
        await connection.getDatabase();
        const saved = await dishes.saveDishToDB({ name: 'Shake', ingredients: [], image: '<svg viewBox="0 0 48 48"><image/></svg>' });
        expect((await dishes.getDishByIdFromDB(idOf(saved)))?.image).toBeNull();
    });

    it('carries the picture through a backup and its restore', async () => {
        const { connection, dishes, maintenance } = load();
        await connection.getDatabase();
        const saved = await dishes.saveDishToDB({ name: 'Shake', ingredients: [], image: SHAKE });
        const backup = await maintenance.exportAllDataFromDB();
        if (!backup) throw new Error('no backup');
        mockDatabase.sqlite.exec('DELETE FROM dishes;');
        expect(await maintenance.importAllDataToDB(backup)).toBe(true);
        expect((await dishes.getDishByIdFromDB(idOf(saved)))?.image).toBe(storedShake());
    });
});

// The meal a dish is filed under (#341) follows the picture's rules.
describe('native dish meal kind', () => {
    it('adds the column to an old database, stores the meal kind, keeps it when left out and clears it on null', async () => {
        mockDatabase.sqlite.exec(`CREATE TABLE dishes (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, servings INTEGER DEFAULT 1,
            total_calories REAL DEFAULT 0, total_protein REAL DEFAULT 0, total_carbs REAL DEFAULT 0, total_fat REAL DEFAULT 0,
            total_price REAL DEFAULT 0, image TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
            INSERT INTO dishes (id, name, created_at, updated_at) VALUES (1, 'Old', '', '');`);
        const { connection, dishes } = load();
        await connection.getDatabase();
        expect((await dishes.getDishByIdFromDB(1))?.mealKind).toBeNull();

        const id = idOf(await dishes.saveDishToDB({ name: 'Porridge', ingredients: [], mealKind: 'breakfast' }));
        expect((await dishes.getDishByIdFromDB(id))?.mealKind).toBe('breakfast');
        await dishes.updateDishInDB(id, { name: 'Oat porridge', ingredients: [] });
        expect((await dishes.getDishByIdFromDB(id))?.mealKind).toBe('breakfast');
        await dishes.updateDishInDB(id, { name: 'Oat porridge', ingredients: [], mealKind: null });
        expect((await dishes.getDishByIdFromDB(id))?.mealKind).toBeNull();
    });
});

// A new picture waits beside the old one until the user takes it (#290).
describe('native waiting dish picture', () => {
    it('is stored as checked, kept when left out, and dropped on null', async () => {
        const { connection, dishes } = load();
        await connection.getDatabase();
        const id = idOf(await dishes.saveDishToDB({ name: 'Shake', ingredients: [], pendingImage: SHAKE }));
        expect((await dishes.getDishByIdFromDB(id))?.pendingImage).toBe(storedShake());
        await dishes.updateDishInDB(id, { name: 'Shake', ingredients: [] });
        expect((await dishes.getDishByIdFromDB(id))?.pendingImage).toBe(storedShake());
        await dishes.updateDishInDB(id, { name: 'Shake', ingredients: [], image: SHAKE, pendingImage: null });
        expect(await dishes.getDishByIdFromDB(id)).toMatchObject({ image: storedShake(), pendingImage: null });
    });
});
