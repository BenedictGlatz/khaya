// The tree on the native backend (ADR 0080), against a real in-memory SQLite.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import { clearAllDataFromDB, exportAllDataFromDB, importAllDataToDB, resetDataInDB } from './maintenance';
import { changeTreeRecordInDB, loadTreeRecordsFromDB } from './tree';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));
beforeAll(() => { mockDatabase = sqliteExpo(); });

it('changes records, keeps them through a reset of the dishes, and carries them through a backup', async () => {
    const planting = { seed: 'moon', plantedAt: '2027-01-01T08:00:00.000Z' } as const;
    await changeTreeRecordInDB('plantings', 'phone', () => planting);
    await changeTreeRecordInDB('points', '2027-01-01', () => 70);
    for (const points of [50, 20]) {
        await changeTreeRecordInDB('waterings', '2027-01-01_phone', (stored) => ({ date: '2027-01-01', points: (stored?.points ?? 0) + points }));
    }
    const all = { plantings: { phone: planting }, waterings: { '2027-01-01_phone': { date: '2027-01-01', points: 70 } }, points: { '2027-01-01': 70 } };
    expect(await loadTreeRecordsFromDB()).toEqual(all);
    await resetDataInDB('ingredients');
    expect(await loadTreeRecordsFromDB()).toEqual(all);

    const backup = await exportAllDataFromDB();
    await clearAllDataFromDB();
    expect(await loadTreeRecordsFromDB()).toEqual({ plantings: {}, waterings: {}, points: {} });
    if (!backup) throw new Error('no backup');
    await importAllDataToDB(backup);
    expect(await loadTreeRecordsFromDB()).toEqual(all);
});

it('restores a backup from before the tree', async () => {
    expect(await importAllDataToDB({ platform: 'native', tables: { app_settings: [{ key: 'x', value: '1' }] } })).toBe(true);
    expect(await loadTreeRecordsFromDB()).toEqual({ plantings: {}, waterings: {}, points: {} });
});

it('says when the records cannot be read, so nobody is asked to plant again', async () => {
    mockDatabase.sqlite.exec('DROP TABLE tree_waterings');
    expect(await loadTreeRecordsFromDB()).toBeNull();
    expect(await changeTreeRecordInDB('waterings', 'x', () => ({ date: '2027-01-01', points: 1 }))).toBe(false);
});
