// Splits and exercises on the native backend (ADR 0049), against a real in-memory SQLite.
import { sqliteExpo } from './sqliteExpo.test-helper';
import type { ExpoLikeDatabase } from './sqliteExpo.test-helper';
import type { Workout } from '@core/training/types';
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

const workout = (id: string, startedAt: string): Workout => ({
    id, date: startedAt.slice(0, 10), startedAt, endedAt: null, dayId: 'd', dayName: 'Legs',
    exercises: [{ id: 'e', exerciseId: 'squat', name: 'Squat', rest: 180, sets: [{ kg: 80, reps: 8, at: 60 }] }],
});

it('saves, replaces and deletes workouts, the oldest first', async () => {
    const older = workout('w1', '2026-12-01T18:00:00.000Z');
    await training.saveWorkoutToDB(workout('w2', '2026-12-08T18:00:00.000Z'));
    await training.saveWorkoutToDB(older);
    await training.saveWorkoutToDB({ ...older, endedAt: '2026-12-01T19:00:00.000Z' });
    expect((await training.loadWorkoutsFromDB()).map(item => [item.id, item.endedAt !== null])).toEqual([['w1', true], ['w2', false]]);
    expect(await training.deleteWorkoutFromDB('w2')).toBe(true);
    expect(await training.loadWorkoutsFromDB()).toEqual([{ ...older, endedAt: '2026-12-01T19:00:00.000Z' }]);
});
