// Splits and exercises on the native backend (ADR 0049), against a real in-memory SQLite.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import * as training from './training';
import { clearAllDataFromDB, exportAllDataFromDB, importAllDataToDB } from './maintenance';

let mockDatabase: ExpoLikeDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn(async () => mockDatabase) }));
beforeAll(() => { mockDatabase = sqliteExpo(); });

const split = (id: string, createdAt: string) => ({ id, name: id, createdAt, days: [{ id: 'd', name: 'Legs', exercises: [] }] });

it('saves, replaces and deletes splits, the oldest first', async () => {
    await training.saveTrainingSplitToDB(split('new', '2026-12-02'));
    await training.saveTrainingSplitToDB(split('old', '2026-12-01'));
    await training.saveTrainingSplitToDB({ ...split('new', '2026-12-02'), name: 'Renamed' });
    expect((await training.loadTrainingSplitsFromDB()).map(item => item.name)).toEqual(['old', 'Renamed']);
    expect(await training.deleteTrainingSplitFromDB('old')).toBe(true);
    expect(await training.loadTrainingSplitsFromDB()).toEqual([{ ...split('new', '2026-12-02'), name: 'Renamed' }]);
});

it('keeps exercises, and carries both through a backup', async () => {
    const exercise = { id: 'squat', muscles: { quads: 0.9 } };
    await training.saveExerciseToDB(exercise);
    const backup = await exportAllDataFromDB();
    await clearAllDataFromDB();
    expect(await training.loadStoredExercisesFromDB()).toEqual([]);
    if (!backup) throw new Error('no backup');
    await importAllDataToDB(backup);
    expect(await training.loadStoredExercisesFromDB()).toEqual([exercise]);
    expect(await training.loadTrainingSplitsFromDB()).toHaveLength(1);
    await training.deleteExerciseFromDB('squat');
    expect(await training.loadStoredExercisesFromDB()).toEqual([]);
});
