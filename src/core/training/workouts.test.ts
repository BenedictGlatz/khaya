import { formatRest, restOf, suggestedRest } from './rest';
import type { TrainingDay, Workout } from './types';
import {
    asQuickWorkout, bestSetOf, countDoneSets, finishWorkout, lastSetsOf, mainMetric, nextOpenSet, openWorkoutOf, progressOf, restEndsAt, startWorkout, withSetAdded, withSetChanged, withSetRemoved, withSetsConfirmed, withSetToggled, workoutMinutes,
} from './workouts';

const START = new Date(2026, 11, 23, 18, 0);
const later = (seconds: number): Date => new Date(START.getTime() + seconds * 1000);
const day: TrainingDay = { id: 'd1', name: 'Push', exercises: [
    { id: 'e1', exerciseId: 'squat', sets: 2, reps: 8, drops: 1 },
    { id: 'e2', exerciseId: 'pullUpWide', sets: 1, reps: 6, drops: 0 },
] };
const start = (history: Workout[] = []): Workout => startWorkout(day, history, entry => ({ name: entry.exerciseId, rest: 180 }), START);
const past = (date: string, kg: number | null, reps: number[]): Workout => ({
    id: date, date, startedAt: `${date}T18:00:00.000Z`, endedAt: `${date}T19:00:00.000Z`, dayId: 'd1', dayName: 'Push',
    exercises: [{ id: 'e1', exerciseId: 'squat', name: 'Squat', rest: 180, sets: reps.map((count, index) => ({ kg, reps: count, at: index })) }],
});

describe('startWorkout', () => {
    it('plans the reps without a weight the first time, drop sets last', () => {
        const workout = start();
        expect(workout).toMatchObject({ date: '2026-12-23', endedAt: null, dayId: 'd1', dayName: 'Push' });
        expect(workout.exercises[0]?.sets).toEqual([{ kg: null, reps: 8, at: null }, { kg: null, reps: 8, at: null }, { kg: null, reps: 8, at: null, drop: true }]);
    });

    it('fills in the latest workout, a set too many like the last one', () => {
        const workout = start([past('2026-12-01', 60, [8, 8]), past('2026-12-08', 65, [7])]);
        expect(workout.exercises[0]?.sets.map(set => [set.kg, set.reps])).toEqual([[65, 7], [65, 7], [null, 8]]);
    });

    it('looks past workouts in which nothing of the exercise was confirmed', () => {
        expect(lastSetsOf([past('2026-12-01', 60, [8]), start()], 'squat')).toEqual([{ kg: 60, reps: 8, at: 0 }]);
    });
});

describe('changing a workout', () => {
    it('confirms the sets a timer ran, and leaves the ones done before as they were', () => {
        const first = withSetToggled(start(), 'e1', 0, later(60));
        const ran = withSetsConfirmed(first, [{ exerciseId: 'e1', set: 0 }, { exerciseId: 'e1', set: 1 }], later(200));
        expect(ran.exercises.map(exercise => exercise.sets.map(set => set.at))).toEqual([[60, 200, null], [null]]);
    });

    it('finds the next open set, across the exercises', () => {
        const workout = start();
        expect(nextOpenSet(workout)).toEqual({ exerciseId: 'e1', set: 0 });
        const squatDone = withSetsConfirmed(workout, [0, 1, 2].map(set => ({ exerciseId: 'e1', set })), later(60));
        expect(nextOpenSet(squatDone)).toEqual({ exerciseId: 'e2', set: 0 });
        expect(nextOpenSet(withSetToggled(squatDone, 'e2', 0, later(90)))).toBeNull();
    });

    it('hands a new weight on to the open sets of the same kind that had the old one', () => {
        const done = withSetToggled(start(), 'e1', 1, later(60));
        const changed = withSetChanged(done, 'e1', 0, { kg: 80 });
        expect(changed.exercises[0]?.sets.map(set => set.kg)).toEqual([80, null, null]);
        expect(withSetChanged(start(), 'e1', 0, { kg: 80 }).exercises[0]?.sets.map(set => set.kg)).toEqual([80, 80, null]);
        expect(withSetChanged(start(), 'e1', 0, { reps: 5 }).exercises[0]?.sets.map(set => set.reps)).toEqual([5, 8, 8]);
    });

    it('confirms a set with its time and opens it again', () => {
        const done = withSetToggled(start(), 'e1', 0, later(95));
        expect(done.exercises[0]?.sets[0]?.at).toBe(95);
        expect(countDoneSets(done)).toEqual({ done: 1, total: 4 });
        expect(countDoneSets(withSetToggled(done, 'e1', 0, later(99))).done).toBe(0);
    });

    it('adds a set like the last one and takes it out again', () => {
        const longer = withSetAdded(withSetToggled(start(), 'e2', 0, later(5)), 'e2');
        expect(longer.exercises[1]?.sets).toEqual([{ kg: null, reps: 6, at: 5 }, { kg: null, reps: 6, at: null }]);
        expect(withSetRemoved(longer, 'e2').exercises[1]?.sets).toHaveLength(1);
        const empty = withSetRemoved(start(), 'e2');
        expect(withSetAdded(empty, 'e2').exercises[1]?.sets).toEqual([{ kg: null, reps: 0, at: null }]);
    });
});

describe('restEndsAt', () => {
    it('counts from the latest set, but not before a drop set or after the last set', () => {
        expect(restEndsAt(start())).toBeNull();
        const first = withSetToggled(start(), 'e1', 0, later(60));
        expect(restEndsAt(first)).toBe(later(240).getTime());
        const second = withSetToggled(first, 'e1', 1, later(300));
        expect(restEndsAt(second)).toBeNull();
        const drop = withSetToggled(second, 'e1', 2, later(320));
        expect(restEndsAt(drop)).toBe(later(500).getTime());
        expect(restEndsAt(withSetToggled(drop, 'e2', 0, later(600)))).toBeNull();
    });
});

describe('finishing and looking back', () => {
    it('keeps only what was done, and nothing without a set', () => {
        expect(finishWorkout(start())).toBeNull();
        const finished = finishWorkout(withSetToggled(start(), 'e2', 0, later(60)));
        expect(finished?.exercises.map(exercise => [exercise.exerciseId, exercise.sets.length])).toEqual([['pullUpWide', 1]]);
        expect(finished?.endedAt).toBe(later(60).toISOString());
    });

    it('knows the workout under way, not one forgotten or ended', () => {
        const open = start();
        expect(openWorkoutOf([past('2026-12-01', 60, [8]), open], later(3600))).toBe(open);
        expect(openWorkoutOf([open], later(13 * 3600))).toBeNull();
        expect(openWorkoutOf([past('2026-12-23', 60, [8])], START)).toBeNull();
    });

    it('follows the heaviest weight, or the most reps with bodyweight only', () => {
        const points = progressOf([past('2026-12-01', 60, [8, 9]), start(), past('2026-12-08', 65, [7])], 'squat');
        expect(points.map(({ date, kg, reps }) => [date, kg, reps])).toEqual([['2026-12-01', 60, 9], ['2026-12-08', 65, 7]]);
        expect(mainMetric(points)).toBe('kg');
        expect(mainMetric(progressOf([past('2026-12-01', null, [8])], 'squat'))).toBe('reps');
    });
});

describe('looking back', () => {
    const bestOf = (...history: Workout[]) => bestSetOf(progressOf(history, 'squat'));

    it('takes the heaviest set, then the most reps, then the first time', () => {
        const best = bestOf(past('2026-12-01', 60, [12]), past('2026-12-08', 80, [5, 6]), past('2026-12-15', 80, [6]));
        expect(best).toMatchObject({ date: '2026-12-08', set: { kg: 80, reps: 6 } });
    });

    it('goes by the reps with bodyweight only', () => {
        expect(bestOf(past('2026-12-01', null, [8, 10]), past('2026-12-08', null, [9]))).toMatchObject({ date: '2026-12-01', set: { kg: null, reps: 10 } });
        expect(bestOf()).toBeNull();
    });

    it('tells how long a workout took', () => {
        const first = past('2026-12-01', 60, [8]);
        expect(workoutMinutes(first)).toBe(60);
        expect(workoutMinutes({ startedAt: first.startedAt, endedAt: first.startedAt })).toBe(1);
        expect(workoutMinutes(start())).toBe(0);
        expect(workoutMinutes(asQuickWorkout(start()))).toBe(0);
    });
});

describe('the rest between sets', () => {
    it('is longer for exercises of several joints, also for the user\'s own', () => {
        expect(suggestedRest('squat', { quads: 1 })).toBe(180);
        expect(suggestedRest('butterfly', { chest: 1, frontDelts: 0.5 })).toBe(120);
        expect(suggestedRest('own-1', { chest: 1, triceps: 0.7 })).toBe(180);
        expect(suggestedRest('own-2', { lats: 1, teres: 1 })).toBe(120);
        expect(restOf({ exerciseId: 'squat', restSeconds: 300 }, {})).toBe(300);
        expect([formatRest(0), formatRest(65), formatRest(600)]).toEqual(['0:00', '1:05', '10:00']);
    });
});
