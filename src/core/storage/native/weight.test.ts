// Weigh-ins on the native backend (#259), against a real in-memory SQLite: the
// source column added to an old database, where a weigh-in came from, and a
// deletion that is noted with its time.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import type * as Connection from './connection';
import type * as Weight from './weight';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));

const load = () => ({
    connection: jest.requireActual<typeof Connection>('./connection'),
    weight: jest.requireActual<typeof Weight>('./weight'),
});

beforeEach(() => {
    jest.resetModules();
    mockDatabase = sqliteExpo();
});

describe('native weigh-ins', () => {
    it('adds the source column to an old database; its weigh-ins have no source', async () => {
        mockDatabase.sqlite.exec(`CREATE TABLE weight_history (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL UNIQUE,
            weight REAL NOT NULL, timestamp TEXT NOT NULL);
            INSERT INTO weight_history (date, weight, timestamp) VALUES ('2026-12-01', 80, '2026-12-01T07:00:00.000Z');`);
        const { connection, weight } = load();
        await connection.getDatabase();
        expect(await weight.loadWeightHistoryFromDB()).toEqual({ '2026-12-01': { weight: 80, timestamp: '2026-12-01T07:00:00.000Z' } });
    });

    it('keeps where a weigh-in came from', async () => {
        const { connection, weight } = load();
        await connection.getDatabase();
        await weight.saveWeightEntryToDB('2026-12-01', 80);
        await weight.saveWeightEntryToDB('2026-12-02', 79.5, null, 'health');
        const history = await weight.loadWeightHistoryFromDB();
        expect(history['2026-12-01']?.source).toBe('manual');
        expect(history['2026-12-02']?.source).toBe('health');
        expect((await weight.getLatestWeightFromDB())?.source).toBe('health');
    });

    it('keeps the day\'s body fat with a new weight unless told otherwise (#319)', async () => {
        const { connection, weight } = load();
        await connection.getDatabase();
        await weight.saveWeightEntryToDB('2026-12-01', 80, null, 'manual', { percent: 18.5, source: 'caliper' });
        await weight.saveWeightEntryToDB('2026-12-01', 79.8, null, 'health');
        expect((await weight.loadWeightHistoryFromDB())['2026-12-01']).toMatchObject({
            weight: 79.8, source: 'health', bodyFat: { percent: 18.5, source: 'caliper' },
        });
        await weight.saveWeightEntryToDB('2026-12-01', 79.8, null, 'health', null);
        expect((await weight.loadWeightHistoryFromDB())['2026-12-01']?.bodyFat).toBeUndefined();
    });

    it('deletes a weigh-in and notes when', async () => {
        const { connection, weight } = load();
        await connection.getDatabase();
        await weight.saveWeightEntryToDB('2026-12-01', 80);
        expect(await weight.deleteWeightEntryFromDB('2026-12-01')).toBe(true);
        expect(await weight.loadWeightHistoryFromDB()).toEqual({});
        expect(Object.keys(await weight.loadWeightDeletionsFromDB())).toEqual(['2026-12-01']);
    });
});
