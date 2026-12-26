import { aimsOf, buildCatalogue, fullExercisesFor, muscleSources, setsBar, weeklySets, withExerciseAdded, withSetsBy } from '.';
import type { MuscleShares, PlannedExercise, TrainingSplit } from '.';

const entry = (exerciseId: string, sets: number, drops = 0): PlannedExercise => ({ id: `e-${exerciseId}`, exerciseId, sets, reps: 8, drops });
const SHARES: Record<string, MuscleShares> = { row: { lats: 0.9, traps: 1 }, pulldown: { lats: 1, traps: 0.2 }, bench: { chest: 1 } };
const musclesOf = (id: string): MuscleShares => SHARES[id] ?? {};
const split: TrainingSplit = { id: 's', name: 'S', createdAt: '2026-01-01', days: [
    { id: 'a', name: 'A', weekdays: [1, 4], exercises: [entry('pulldown', 5), entry('bench', 3)] },
    { id: 'b', name: 'B', exercises: [entry('row', 3, 1), { ...entry('bag', 3), seconds: 180 }] },
] };

describe('muscleSources', () => {
    it('lists what trains a muscle, the most first, by share and by how often its training comes', () => {
        const sources = muscleSources(split, 'traps', musclesOf);
        expect(sources.map(({ dayName, entry: { exerciseId }, share, times, total }) => [dayName, exerciseId, share, times, total])).toEqual([['B', 'row', 1, 1, 4], ['A', 'pulldown', 0.2, 2, 2]]);
    });

    it('adds up to the weekly sets of the muscle', () => {
        const total = muscleSources(split, 'lats', musclesOf).reduce((sum, source) => sum + source.total, 0);
        const lats = weeklySets(split, musclesOf).flatMap(part => part.muscles).find(({ muscle }) => muscle === 'lats');
        expect(total).toBeCloseTo((lats?.sets ?? 0) + (lats?.drops ?? 0));
    });
});

describe('changing the sets of a muscle', () => {
    it('offers the exercises that hit it fully and are not planned yet', () => {
        const catalogue = buildCatalogue([{ id: 'own-1', name: 'A shrug', muscles: { traps: 1 } }], id => id, 'en');
        const before = fullExercisesFor(split, 'traps', catalogue).map(({ id }) => id);
        expect(before).toContain('own-1');
        expect(before).toContain('shrugs');
        expect(catalogue.filter(({ id }) => before.includes(id)).every(({ muscles }) => muscles.traps === 1)).toBe(true);
        expect(fullExercisesFor(withExerciseAdded(split, 'a', entry('own-1', 3)), 'traps', catalogue).map(({ id }) => id)).not.toContain('own-1');
    });

    it('changes the sets of one planned exercise within its limits', () => {
        const setsAfter = (by: number) => withSetsBy(split, 'e-row', by, 6).days[1]?.exercises[0]?.sets;
        expect([setsAfter(1), setsAfter(9), setsAfter(-9)]).toEqual([4, 6, 1]);
        expect(withSetsBy(split, 'e-row', 1, 6).days[0]).toEqual(split.days[0]);
    });
});

describe('setsBar', () => {
    const aims = { minimum: 4, best: { min: 12, max: 20 } };

    it('fills one piece after the other', () => {
        expect(setsBar(16, aims)).toEqual({ pieces: [{ sets: 4, filled: 1 }, { sets: 8, filled: 1 }, { sets: 8, filled: 0.5 }], beyond: 0 });
        expect(setsBar(2, aims).pieces.map(piece => piece.filled)).toEqual([0.5, 0, 0]);
    });

    it('tells how far it goes beyond the best range', () => {
        expect(setsBar(39.1, aims)).toMatchObject({ pieces: [{ filled: 1 }, { filled: 1 }, { filled: 1 }], beyond: 19 });
        expect(setsBar(20.3, aims).beyond).toBe(0);
    });

    it('leaves out the middle where the best range starts at the minimum', () => {
        const strong = aimsOf('chest', 'beginner', 'strong');
        expect(strong && setsBar(3, strong).pieces).toEqual([{ sets: 1, filled: 1 }, { sets: 4, filled: 0.5 }]);
    });
});
