// Splits and exercises on the web backend (ADR 0049), and how the sync splits them.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { joinEntry, splitEntry } from '@core/sync/records';
import { STORAGE_KEYS } from './keys';
import type { Workout } from '@core/training/types';
import * as training from './training';

const split = (id: string, createdAt: string) => ({ id, name: id, createdAt, days: [] });

beforeEach(() => AsyncStorage.clear());

it('saves, replaces and deletes splits, the oldest first', async () => {
    await training.saveTrainingSplitToDB(split('new', '2026-12-02'));
    await training.saveTrainingSplitToDB(split('old', '2026-12-01'));
    await training.saveTrainingSplitToDB({ ...split('new', '2026-12-02'), name: 'Renamed' });
    expect((await training.loadTrainingSplitsFromDB()).map(item => item.name)).toEqual(['old', 'Renamed']);
    await training.deleteTrainingSplitFromDB('old');
    expect((await training.loadTrainingSplitsFromDB()).map(item => item.id)).toEqual(['new']);
});

it('saves and deletes exercises', async () => {
    await training.saveExerciseToDB({ id: 'squat', muscles: { quads: 0.9 } });
    expect(await training.loadStoredExercisesFromDB()).toEqual([{ id: 'squat', muscles: { quads: 0.9 } }]);
    await training.deleteExerciseFromDB('squat');
    expect(await training.loadStoredExercisesFromDB()).toEqual([]);
});

it('syncs each split as a record of its own', async () => {
    await training.saveTrainingSplitToDB(split('a', '2026-12-01'));
    await training.saveTrainingSplitToDB(split('b', '2026-12-02'));
    const text = (await AsyncStorage.getItem(STORAGE_KEYS.TRAINING_SPLITS)) ?? '';
    const parts = splitEntry(STORAGE_KEYS.TRAINING_SPLITS, text);
    expect([...parts.keys()]).toEqual(['a', 'b']);
    expect(JSON.parse(joinEntry(STORAGE_KEYS.TRAINING_SPLITS, parts) ?? '')).toEqual(JSON.parse(text));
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
