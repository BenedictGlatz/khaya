import {
    EXERCISE_LIBRARY, MUSCLES, MUSCLES_OF_GROUP, SPLIT_TEMPLATES, buildCatalogue, countSets, createSplit, groupShare, groupsOfDay, isOptionalPart, mainGroupOf, mainMuscleOf,
    moveItem, planExercise, weeklySets, withDay, withoutExercise, withoutLastOf,
} from '.';
import type { MuscleShares, PlannedExercise } from '.';

const entry = (exerciseId: string, sets: number, drops = 0): PlannedExercise => ({ id: `${exerciseId}-${sets}`, exerciseId, sets, reps: 8, drops });
const SHARES: Record<string, MuscleShares> = {
    row: { lats: 0.9, traps: 1, biceps: 0.6 },
    bench: { chest: 1, triceps: 0.7 },
};
const musclesOf = (id: string): MuscleShares => SHARES[id] ?? {};

describe('muscle groups', () => {
    it('holds every muscle in exactly one group', () => {
        expect(Object.values(MUSCLES_OF_GROUP).flat().sort()).toEqual([...MUSCLES].sort());
    });

    it('gives a group the share of its most trained muscle, not the sum', () => {
        expect(groupShare({ lats: 0.9, traps: 1, teres: 0.8 }, 'back')).toBe(1);
        expect(groupShare({ chest: 1 }, 'back')).toBe(0);
    });

    it('files an exercise under the group it trains most', () => {
        expect(mainGroupOf({ triceps: 0.7, chest: 1 })).toBe('chest');
        expect(mainGroupOf({})).toBe('other');
    });

    it('finds the muscle of a group an exercise trains most', () => {
        expect(mainMuscleOf({ frontDelts: 0.2, sideDelts: 1, chest: 1 }, 'shoulders')).toBe('sideDelts');
        expect(mainMuscleOf({ chest: 1 }, 'legs')).toBeNull();
    });
});

describe('weeklySets', () => {
    const split = { days: [
        { id: 'a', name: 'A', exercises: [entry('row', 3, 2), entry('bench', 3)] },
        { id: 'b', name: 'B', exercises: [entry('bench', 2), entry('gone', 5)] },
    ] };
    const byGroup = new Map(weeklySets(split, musclesOf).map(part => [part.part, part]));

    it('adds up the days by share and keeps the drop sets apart', () => {
        expect(byGroup.get('back')).toMatchObject({ sets: 3, drops: 2 });
        expect(byGroup.get('chest')).toMatchObject({ sets: 5, drops: 0 });
        expect(byGroup.get('triceps')?.sets).toBeCloseTo(3.5);
    });

    it('lists the trained muscles of a group, and groups without sets', () => {
        expect(byGroup.get('back')?.muscles.map(muscle => muscle.muscle)).toEqual(['lats', 'traps']);
        expect(byGroup.get('forearms')).toEqual({ part: 'forearms', sets: 0, drops: 0, muscles: [] });
    });

    it('counts the legs in parts', () => {
        const legs = weeklySets({ days: [{ id: 'l', name: 'L', exercises: [entry('squat', 4)] }] }, () => ({ quads: 1, glutes: 0.5 }));
        expect(legs.map(part => part.part)).toEqual([
            'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs', 'quads', 'hamstrings', 'glutes', 'otherLegs',
        ]);
        expect(legs.filter(part => isOptionalPart(part.part)).map(part => part.part)).toEqual(['forearms', 'otherLegs']);
        expect(legs.filter(part => part.sets > 0).map(part => [part.part, part.sets])).toEqual([['quads', 4], ['glutes', 2]]);
    });

    it('counts sets as entered, and names a day by what it trains most', () => {
        const exercises = [entry('bench', 2), entry('row', 3, 2)];
        expect(countSets(exercises)).toEqual({ sets: 5, drops: 2 });
        expect(groupsOfDay(exercises, id => mainGroupOf(musclesOf(id)))).toEqual(['back', 'chest']);
    });
});

describe('the exercises', () => {
    it('have unique ids and shares from 0 to 1', () => {
        expect(new Set(EXERCISE_LIBRARY.map(exercise => exercise.id)).size).toBe(EXERCISE_LIBRARY.length);
        for (const share of EXERCISE_LIBRARY.flatMap(exercise => Object.values<number>(exercise.muscles))) {
            expect(share).toBeGreaterThan(0);
            expect(share).toBeLessThanOrEqual(1);
        }
    });

    it('take the changes of the user and their own exercises', () => {
        const catalogue = buildCatalogue([
            { id: 'squat', muscles: { quads: 0.5 } },
            { id: 'cardio', name: 'Aa Rowing', muscles: {} },
            { id: 'own-1', name: 'Zz Curl', muscles: { biceps: 1 } },
        ], id => `library ${id}`, 'en');
        expect(catalogue).toHaveLength(EXERCISE_LIBRARY.length + 1);
        expect(catalogue[0]).toMatchObject({ id: 'cardio', name: 'Aa Rowing', origin: 'changed', group: 'other', sport: 'cardio', measure: 'minutes' });
        expect(catalogue.at(-1)).toMatchObject({ id: 'own-1', origin: 'own', group: 'biceps', sport: 'strength', measure: 'sets' });
        expect(catalogue.find(exercise => exercise.id === 'squat')).toMatchObject({ name: 'library squat', muscles: { quads: 0.5 }, origin: 'changed' });
        expect(catalogue.find(exercise => exercise.id === 'deadlift')?.origin).toBe('library');
    });
});

describe('splits', () => {
    it('are copied from a template with ids of their own', () => {
        for (const template of SPLIT_TEMPLATES) {
            const split = createSplit('Mine', template, day => `day ${day}`);
            expect(split.days).toHaveLength(template.days.length);
            const ids = [split.id, ...split.days.flatMap(day => [day.id, ...day.exercises.map(exercise => exercise.id)])];
            expect(new Set(ids).size).toBe(ids.length);
        }
        expect(createSplit('Empty', null, day => day).days).toEqual([]);
    });

    it('plan a warm-up without sets', () => {
        expect(planExercise({ id: 'squat', group: 'legs', sport: 'strength', measure: 'sets' })).toMatchObject({ exerciseId: 'squat', sets: 3, reps: 8, drops: 0 });
        expect(planExercise({ id: 'warmupHandstand', group: 'other', sport: 'strength', measure: 'sets' }).sets).toBe(0);
        expect(planExercise({ id: 'heavyBag', group: 'other', sport: 'boxing', measure: 'rounds' })).toMatchObject({ sets: 3, reps: 0, seconds: 180 });
    });

    it('move an item, and not beyond the ends', () => {
        expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
        expect(moveItem(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
        expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    });

    it('replace a day or add a new one, and lose a deleted exercise', () => {
        const split = { id: 's', name: 'S', createdAt: '', days: [{ id: 'a', name: 'A', exercises: [entry('row', 3), entry('bench', 3)] }] };
        expect(withDay(split, { id: 'a', name: 'New', exercises: [] }).days).toEqual([{ id: 'a', name: 'New', exercises: [] }]);
        expect(withDay(split, { id: 'b', name: 'B', exercises: [] }).days.map(day => day.id)).toEqual(['a', 'b']);
        expect(withoutExercise(split, 'row').days[0]?.exercises.map(exercise => exercise.exerciseId)).toEqual(['bench']);
        expect(withoutExercise(split, 'squat')).toBe(split);
    });

    it('takes out only the entry of an exercise that was added last', () => {
        const planned = [entry('row', 5), entry('bench', 3), entry('row', 3)];
        expect(withoutLastOf(planned, 'row')).toEqual([planned[0], planned[1]]);
        expect(withoutLastOf(planned, 'squat')).toEqual(planned);
    });
});
