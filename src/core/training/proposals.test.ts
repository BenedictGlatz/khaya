import { newPercentProgression, newRepsProgression } from './progression';
import { isLighterWeek, isStalled, proposeSets } from './proposals';
import type { LoggedExercise, LoggedSet, PlannedExercise, Workout } from './types';
import { finishWorkout, startWorkout } from './workouts';

const TODAY = '2026-12-28';
const range = newRepsProgression(8);
const entry: PlannedExercise = { id: 'e', exerciseId: 'squat', sets: 3, reps: 8, drops: 0, progression: range };
const done = (kg: number | null, ...reps: number[]): LoggedSet[] => reps.map(count => ({ kg, reps: count, at: 1 }));
const workout = (date: string, sets: LoggedSet[], more: Partial<LoggedExercise> = {}): Workout => ({
    id: date, date, startedAt: `${date}T10:00:00.000Z`, endedAt: `${date}T11:00:00.000Z`, dayId: 'd', dayName: 'Legs',
    exercises: [{ id: 'e', exerciseId: 'squat', name: '', rest: 90, sets, ...more }],
});
const proposed = (planned: PlannedExercise, history: Workout[], date = TODAY) => {
    const proposal = proposeSets(planned, history, date);
    return { kg: proposal?.sets.map(set => set.kg), reps: proposal?.sets.map(set => set.reps), kind: proposal?.reason.kind };
};

describe('reps, then weight', () => {
    it('starts at the lower end without a weight', () => {
        expect(proposed(entry, [])).toEqual({ kg: [null, null, null], reps: [8, 8, 8], kind: 'first' });
    });

    it('proposes more weight at the lower end once every planned set reached the top', () => {
        expect(proposed(entry, [workout('2026-12-20', done(80, 12, 12, 13))])).toEqual({ kg: [82.5, 82.5, 82.5], reps: [8, 8, 8], kind: 'raise' });
    });

    it('stays at the weight and aims for one rep more otherwise', () => {
        expect(proposed(entry, [workout('2026-12-20', done(80, 12, 11, 9))])).toEqual({ kg: [80, 80, 80], reps: [12, 12, 10], kind: 'reps' });
        // A set left out, or one with less weight, is not reached.
        expect(proposed(entry, [workout('2026-12-20', done(80, 12, 12))]).kind).toBe('reps');
        expect(proposed(entry, [workout('2026-12-20', [...done(80, 12, 12), ...done(75, 12)])])).toEqual({ kg: [80, 80, 80], reps: [12, 12, 12], kind: 'reps' });
    });

    it('leaves out drop sets and sets not confirmed', () => {
        const sets: LoggedSet[] = [...done(80, 12, 12, 12), { kg: 50, reps: 5, at: 1, drop: true }, { kg: 80, reps: 3, at: null }];
        expect(proposed(entry, [workout('2026-12-20', sets)]).kind).toBe('raise');
    });

    it('goes by the weaker side of an exercise done once per side', () => {
        const sides = (left: number, right: number): LoggedSet[] => [{ kg: 20, reps: left, at: 1, side: 'left' }, { kg: 20, reps: right, at: 2, side: 'right' }];
        const single = { ...entry, sets: 2 };
        expect(proposed(single, [workout('2026-12-20', [...sides(12, 12), ...sides(12, 12)])]).kind).toBe('raise');
        expect(proposed(single, [workout('2026-12-20', [...sides(12, 12), ...sides(12, 10)])])).toEqual({ kg: [20, 20], reps: [12, 11], kind: 'reps' });
    });

    it('only says that the range is reached with bodyweight only', () => {
        const history = ['2026-12-10', '2026-12-13', '2026-12-16', '2026-12-20'].map(date => workout(date, done(null, 12, 12, 12)));
        expect(proposed(entry, history)).toEqual({ kg: [null, null, null], reps: [12, 12, 12], kind: 'reached' });
        expect(isStalled(entry, history, TODAY)).toBe(false);
        expect(proposed(entry, [workout('2026-12-20', done(null, 9, 8, 8))]).kg).toEqual([null, null, null]);
    });

    it('goes by its own entry when the exercise is planned twice, else by any training of it', () => {
        const history = [workout('2026-12-20', done(80, 8, 8, 8)), workout('2026-12-22', done(50, 9, 9, 9), { id: 'light' })];
        expect(proposed(entry, history).kg).toEqual([80, 80, 80]);
        expect(proposed({ ...entry, id: 'copy' }, history).kg).toEqual([50, 50, 50]);
    });

    it('is lighter for a week and then goes on where it was', () => {
        const light = { ...entry, progression: { ...range, lighterFrom: TODAY } };
        const history = [workout('2026-12-20', done(80, 10, 9, 8))];
        expect(isLighterWeek(light.progression, '2027-01-03')).toBe(true);
        expect(isLighterWeek(light.progression, '2027-01-04')).toBe(false);
        expect(proposed(light, history)).toEqual({ kg: [72.5, 72.5], reps: [8, 8], kind: 'lighter' });
        const after = [...history, workout(TODAY, done(72.5, 8, 8), { reason: { kind: 'lighter' } })];
        expect(proposed(light, after, '2027-01-04')).toEqual({ kg: [80, 80, 80], reps: [11, 10, 9], kind: 'reps' });
    });
});

describe('percent cycle', () => {
    const squat = { ...entry, reps: 5, progression: newPercentProgression(200, '2026-12-14') };

    it('takes weight and week from the cycle, whatever was lifted last time', () => {
        expect(proposeSets(squat, [workout('2026-12-20', done(300, 1))], TODAY)).toEqual({
            sets: Array.from({ length: 3 }, () => ({ kg: 160, reps: 5, at: null })), reason: { kind: 'cycle', week: 3, weeks: 6, percent: 80, max: 200 },
        });
    });

    it('has one set fewer in the deload week, but at least one', () => {
        expect(proposed(squat, [], '2027-01-25')).toEqual({ kg: [150, 150], reps: [5, 5], kind: 'deload' });
        expect(proposed({ ...squat, sets: 1 }, [], '2027-01-25').kg).toEqual([150]);
    });

    it('proposes nothing without a calculation max', () => {
        expect(proposeSets({ ...squat, progression: newPercentProgression(0, '2026-12-14') }, [], TODAY)).toBeNull();
    });
});

describe('isStalled', () => {
    const dates = ['2026-12-01', '2026-12-04', '2026-12-08', '2026-12-11'];
    const same = dates.map(date => workout(date, done(80, 10, 9, 8)));

    it('tells after three workouts that beat nothing before them', () => {
        expect(isStalled(entry, same, TODAY)).toBe(true);
        expect(isStalled(entry, same.slice(1), TODAY)).toBe(false);
        expect(isStalled({ ...entry, progression: undefined }, same, TODAY)).toBe(false);
    });

    it('counts a rep more or more weight as progress', () => {
        expect(isStalled(entry, [...same.slice(0, 3), workout('2026-12-11', done(80, 10, 10, 8))], TODAY)).toBe(false);
        expect(isStalled(entry, [...same.slice(0, 3), workout('2026-12-11', done(82.5, 8, 8, 8))], TODAY)).toBe(false);
    });

    it('waits for three new workouts after it was closed or a lighter week', () => {
        for (const progression of [{ ...range, hintClosed: '2026-12-11' }, { ...range, lighterFrom: '2026-12-11' }]) {
            const quiet = { ...entry, progression };
            expect(isStalled(quiet, same, TODAY)).toBe(false);
            const later = ['2026-12-19', '2026-12-22', '2026-12-26'].map(date => workout(date, done(80, 10, 9, 8)));
            expect(isStalled(quiet, [...same, ...later.slice(1)], TODAY)).toBe(false);
            expect(isStalled(quiet, [...same, ...later], TODAY)).toBe(true);
        }
    });
});

describe('startWorkout with a progression', () => {
    const now = new Date(2026, 11, 28, 18);
    const start = (planned: PlannedExercise, history: Workout[], eachSide = false) =>
        startWorkout({ id: 'd', name: 'Legs', exercises: [planned] }, history, () => ({ name: 'Squat', rest: 90, eachSide }), now);

    it('keeps the reason with the workout, and fills in drop sets as last time', () => {
        const history = [workout('2026-12-20', [...done(80, 12, 12, 12), { kg: 50, reps: 15, at: 1, drop: true }])];
        const [exercise] = start({ ...entry, drops: 1 }, history).exercises;
        expect(exercise?.reason).toEqual({ kind: 'raise', reps: 12, step: 2.5 });
        expect(exercise?.sets.map(({ kg, reps, drop }) => [kg, reps, drop])).toEqual([[82.5, 8, undefined], [82.5, 8, undefined], [82.5, 8, undefined], [50, 15, true]]);
        const begun = start(entry, history);
        expect(finishWorkout({ ...begun, exercises: begun.exercises.map(one => ({ ...one, sets: done(82.5, 8) })) })?.exercises[0]?.reason?.kind).toBe('raise');
    });

    it('splits each set into both sides', () => {
        expect(start({ ...entry, sets: 1 }, [], true).exercises[0]?.sets.map(({ side }) => side)).toEqual(['left', 'right']);
    });

    it('fills in as before without one', () => {
        const [exercise] = start({ ...entry, progression: undefined }, [workout('2026-12-20', done(80, 12, 12, 12))]).exercises;
        expect(exercise).not.toHaveProperty('reason');
        expect(exercise?.sets.map(({ kg, reps }) => [kg, reps])).toEqual([[80, 12], [80, 12], [80, 12]]);
    });
});
