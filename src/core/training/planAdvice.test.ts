import { buildCatalogue } from './exerciseCatalogue';
import { adviceKey, byUrgency, isFollowed, keptAdvice, planAdvice, planCover, withLess } from './planAdvice';
import type { LessAdvice, PlanAdvice } from './planAdvice';
import type { MuscleShares, PlannedExercise, TrainingSplit } from './types';

const catalogue = buildCatalogue([], id => id, 'en');
const musclesOf = (id: string): MuscleShares => catalogue.find(exercise => exercise.id === id)?.muscles ?? {};
const goals = { level: 'intermediate', focuses: {} } as const;
const entry = (exerciseId: string, sets: number): PlannedExercise => ({ id: `e-${exerciseId}`, exerciseId, sets, reps: 8, drops: 0 });
const planOf = (days: Record<string, PlannedExercise[]>): TrainingSplit =>
    ({ id: 's', name: 's', createdAt: '', days: Object.entries(days).map(([id, exercises]) => ({ id, name: id, exercises })) });
const isLess = (advice: PlanAdvice): advice is LessAdvice => advice.kind === 'less';

const upper = planOf({ push: [entry('bbBenchpress1ct', 4), entry('butterfly', 4), entry('cablePushdowns', 3)], pull: [entry('cableRowsWide', 5), entry('pullUpWide', 5)], legs: [entry('legExtensionMachine', 3)] });

describe('planCover', () => {
    it('judges every part that has a range, the most urgent first', () => {
        const cover = byUrgency(planCover(planOf({ a: [entry('lateralRaises', 20), entry('crunches', 1), entry('butterfly', 9)] }), musclesOf, goals));
        expect(cover[0]).toMatchObject({ count: { part: 'shoulders' }, status: 'high' });
        expect(cover.map(({ status }) => status).lastIndexOf('low')).toBeLessThan(cover.findIndex(({ status }) => status === 'best'));
        expect(cover.map(({ count: { part } }) => part)).not.toContain('forearms');
    });
});

describe('planAdvice', () => {
    it('adds what closes several gaps at once, to the training that works the same muscles', () => {
        const [first] = planAdvice(upper, catalogue, goals);
        // The usual squat, not one of its variants.
        expect(first).toMatchObject({ kind: 'add', exercise: { id: 'squat' }, dayId: 'legs' });
        expect(first?.parts).toEqual(expect.arrayContaining(['glutes', 'quads']));
    });

    it('advises nothing that is planned already, no other sport, and nothing without a training', () => {
        const added = planAdvice(upper, catalogue, goals).map(({ exercise }) => exercise);
        expect(added.every(({ sport }) => sport === 'strength')).toBe(true);
        expect(added.map(({ id }) => id)).not.toContain('legExtensionMachine');
        expect(planAdvice(planOf({}), catalogue, goals)).toEqual([]);
        // A run is no place for a squat.
        const withRun = planOf({ run: [{ ...entry('treadmill', 1), seconds: 1200 }], legs: [entry('legExtensionMachine', 3)] });
        expect(planAdvice(withRun, catalogue, goals).every(({ dayId }) => dayId === 'legs')).toBe(true);
    });

    it('gets every part closer to its best range', () => {
        const missing = (split: TrainingSplit): number => planCover(split, musclesOf, goals).reduce((sum, { count, aims }) => sum + Math.max(0, aims.best.min - count.sets), 0);
        const followed = planAdvice(upper, catalogue, goals).reduce((split, advice) => (advice.kind === 'add'
            ? { ...split, days: split.days.map(day => (day.id === advice.dayId ? { ...day, exercises: [...day.exercises, entry(advice.exercise.id, advice.sets)] } : day)) }
            : split), upper);
        expect(missing(followed)).toBeLessThan(missing(upper) / 2);
    });

    it('leaves an exercise out when there is enough without it, and shortens it otherwise', () => {
        const [far] = planAdvice(planOf({ a: [entry('lateralRaises', 4), entry('cableLateralRaises', 4), entry('lateralRaisesMachine', 4), entry('dumbbellLateralRaises', 4), entry('frontRaises', 4)] }), catalogue, goals).filter(isLess);
        expect(far).toMatchObject({ to: 0, parts: ['shoulders'] });
        const [near] = planAdvice(planOf({ a: [entry('lateralRaises', 9), entry('cableLateralRaises', 9)] }), catalogue, goals).filter(isLess);
        // Half of the nine sets, rounded up.
        expect(near).toMatchObject({ to: 5 });
    });

    it('is quiet about a plan that is fine', () => {
        const fine = planOf({ a: [entry('butterfly', 10), entry('cableRowsWide', 10), entry('lateralRaises', 5), entry('dumbbellCurl', 6), entry('cableExtension1Arm', 10), entry('crunches', 9), entry('squat', 9), entry('legCurlMachine', 6)] });
        expect(planCover(fine, musclesOf, goals).filter(({ status }) => status !== 'best')).toEqual([]);
        expect(planAdvice(fine, catalogue, goals)).toEqual([]);
    });
});

describe('following advice', () => {
    const plan = planOf({ a: [entry('lateralRaises', 4), entry('cableLateralRaises', 4), entry('lateralRaisesMachine', 4), entry('dumbbellLateralRaises', 4), entry('frontRaises', 4)] });
    const less = planAdvice(plan, catalogue, goals).find(isLess);

    it('takes sets away and gives them back where they were', () => {
        if (!less) throw new Error('no advice');
        const [training] = plan.days;
        if (!training) throw new Error('no training');
        const followed = withLess(training.exercises, less, true);
        expect(isFollowed(less, plan)).toBe(false);
        expect(isFollowed(less, { days: [{ ...training, exercises: followed }] })).toBe(true);
        expect(followed).toHaveLength(4);
        expect(withLess(followed, less, false)).toEqual(training.exercises);
        const shorter = { ...less, to: 2 };
        const shortened = withLess(training.exercises, shorter, true);
        expect(shortened[less.place]?.sets).toBe(2);
        expect(withLess(shortened, shorter, false)).toEqual(training.exercises);
    });

    it('keeps what was followed in its place, drops what no longer helps, and adds new advice at the end', () => {
        const shown = planAdvice(upper, catalogue, goals);
        const [first] = shown;
        if (first?.kind !== 'add') throw new Error('no advice');
        const next = { ...upper, days: upper.days.map(day => (day.id === first.dayId ? { ...day, exercises: [...day.exercises, entry(first.exercise.id, 4)] } : day)) };
        const now = keptAdvice(shown, planAdvice(next, catalogue, goals), next, planCover(next, musclesOf, goals));
        expect(now[0]).toBe(first);
        expect(new Set(now.map(adviceKey)).size).toBe(now.length);
        const status = new Map(planCover(next, musclesOf, goals).map(cover => [cover.count.part, cover.status]));
        expect(now.slice(1).filter(advice => advice.kind === 'add').every(({ parts }) => parts.some(part => status.get(part) !== 'best'))).toBe(true);
    });
});
