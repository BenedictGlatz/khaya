import { newPercentProgression, newRepsProgression, progressionOf, roundWeight, withProgression } from './progression';
import type { PlannedExercise, Progression } from './types';

const entry: PlannedExercise = { id: 'e', exerciseId: 'squat', sets: 3, reps: 8, drops: 0 };
const cycle = newPercentProgression(200, '2026-12-07');

describe('progressionOf', () => {
    it('is off for a plan from before, and for anything it cannot read', () => {
        expect(progressionOf(entry)).toBeNull();
        const broken: unknown[] = [null, 'reps', {}, { kind: 'waves' }, { kind: 'reps', min: 8 }, { kind: 'reps', min: 12, max: 8, step: 2.5 }, { ...cycle, weeks: 2.5 }, { ...cycle, weeks: 0 },
            { ...cycle, rounding: 0 }, { ...cycle, from: undefined }, { ...cycle, from: 'yesterday' }, { ...cycle, max: Number.NaN }];
        for (const progression of broken) expect(progressionOf({ ...entry, progression: progression as Progression })).toBeNull();
    });

    it('reads both kinds, but only for sets of reps', () => {
        expect(progressionOf({ ...entry, progression: cycle })).toEqual(cycle);
        const progression = newRepsProgression(8);
        expect(progressionOf({ ...entry, progression })).toEqual({ kind: 'reps', min: 8, max: 12, step: 2.5 });
        expect(progressionOf({ ...entry, progression, sets: 0 })).toBeNull();
        expect(progressionOf({ ...entry, progression, seconds: 30 })).toBeNull();
        expect(progressionOf({ ...entry, progression, by: 'time' })).toBeNull();
    });
});

describe('withProgression', () => {
    it('lets the planned reps follow the range, and leaves nothing behind when it is off', () => {
        const ranged = withProgression(entry, { kind: 'reps', min: 6, max: 10, step: 1 });
        expect(ranged.reps).toBe(6);
        expect(withProgression(ranged, null)).toEqual({ ...entry, reps: 6 });
        expect(withProgression(entry, cycle).reps).toBe(8);
    });
});

describe('roundWeight', () => {
    it.each([[151, 2.5, 150], [151.25, 2.5, 152.5], [77.6, 0.5, 77.5], [101, 5, 100], [33.3, 1.25, 33.75], [0, 2.5, 0]])('rounds %p kg by %p to %p', (kg, step, rounded) => {
        expect(roundWeight(kg, step)).toBe(rounded);
    });
});
