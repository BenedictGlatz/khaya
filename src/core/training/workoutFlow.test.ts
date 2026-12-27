import type { LoggedExercise, LoggedSet, Workout } from './types';
import { biggestGain, nextExerciseOf, runningRest, stateOfExercise } from './workoutFlow';

const START = new Date(2026, 11, 26, 18, 0);
const set = (at: number | null, kg: number | null = 60, reps = 8, more: Partial<LoggedSet> = {}): LoggedSet => ({ kg, reps, at, ...more });
const exercise = (id: string, sets: LoggedSet[], more: Partial<LoggedExercise> = {}): LoggedExercise => ({ id, exerciseId: id, name: id, rest: 120, sets, ...more });
const workout = (...exercises: LoggedExercise[]): Workout => ({
    id: 'w', date: '2026-12-26', startedAt: START.toISOString(), endedAt: null, dayId: 'd', dayName: 'Day', exercises,
});

describe('stateOfExercise', () => {
    it('tells the first set and the last one', () => {
        expect(stateOfExercise(exercise('a', [set(null), set(null)]))).toBe('open');
        expect(stateOfExercise(exercise('a', [set(null), set(60)]))).toBe('begun');
        expect(stateOfExercise(exercise('a', [set(60)]))).toBe('done');
        expect(stateOfExercise(exercise('a', []))).toBe('done');
    });
});

describe('nextExerciseOf', () => {
    const [done, begun, open] = [[set(1)], [set(1), set(null)], [set(null)]];

    it('goes on with what was begun, wherever it stands', () => {
        expect(nextExerciseOf(workout(exercise('a', open), exercise('b', begun)))?.id).toBe('b');
    });

    it('goes down from the one just finished, and comes back to those left out', () => {
        const some = workout(exercise('a', open), exercise('b', done), exercise('c', open));
        expect(nextExerciseOf(some, 'b')?.id).toBe('c');
        expect(nextExerciseOf(some)?.id).toBe('a');
        expect(nextExerciseOf(workout(exercise('a', open), exercise('b', done)), 'b')?.id).toBe('a');
        expect(nextExerciseOf(workout(exercise('a', done)))).toBeNull();
    });
});

describe('runningRest', () => {
    const over = (seconds: number): number => START.getTime() + seconds * 1000;

    it('counts from the latest set, whichever exercise it was in', () => {
        expect(runningRest(workout(exercise('a', [set(null)])))).toBeNull();
        expect(runningRest(workout(exercise('a', [set(300), set(null)], { rest: 60 }), exercise('b', [set(200), set(null)]))))
            .toEqual({ exerciseId: 'a', seconds: 60, endsAt: over(360) });
    });

    it('is left out before a drop set, after the last set and where none is meant', () => {
        const drop = set(null, 40, 10, { drop: true });
        expect(runningRest(workout(exercise('a', [set(60), drop])))).toBeNull();
        expect(runningRest(workout(exercise('a', [set(60), { ...drop, at: 90 }]), exercise('b', [set(null)])))?.endsAt).toBe(over(210));
        expect(runningRest(workout(exercise('a', [set(60)])))).toBeNull();
        expect(runningRest(workout(exercise('a', [set(60), set(null)], { rest: 0 })))).toBeNull();
    });
});

describe('biggestGain', () => {
    const before = [workout(exercise('row', [set(1, 55, 8), set(2, 55, 8)]), exercise('press', [set(1, 80, 6)]), exercise('dips', [set(1, null, 10)]))];

    it('names the weight that went up the most, before any reps', () => {
        const now = workout(exercise('press', [set(1, 81, 6)]), exercise('row', [set(1, 57.5, 8), set(2, 57.5, 6)]), exercise('dips', [set(1, null, 15)]));
        expect(biggestGain(now, before)).toEqual({ name: 'row', by: 'kg', amount: 2.5 });
    });

    it('counts reps with the same weight, or without one', () => {
        expect(biggestGain(workout(exercise('row', [set(1, 55, 9), set(2, 55, 8)]), exercise('dips', [set(1, null, 13)])), before)).toEqual({ name: 'dips', by: 'reps', amount: 3 });
    });

    it('finds nothing in less weight, open sets, time, or a first time', () => {
        expect(biggestGain(workout(exercise('row', [set(1, 50, 20)])), before)).toBeNull();
        expect(biggestGain(workout(exercise('row', [set(null, 90, 8)])), before)).toBeNull();
        expect(biggestGain(workout(exercise('row', [set(1, null, 0, { seconds: 90 })], { measure: 'holds' })), before)).toBeNull();
        expect(biggestGain(workout(exercise('new', [set(1)])), before)).toBeNull();
    });
});
