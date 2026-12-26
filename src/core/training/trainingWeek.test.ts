import { withDay } from './splits';
import { activeSplitOf, todaysTraining } from './trainingWeek';
import type { TrainingSplit, Workout } from './types';

const MONDAY = '2026-12-21';
const FRIDAY = '2026-12-25';
const split: TrainingSplit = {
    id: 's1', name: 'Mine', createdAt: '', days: [
        { id: 'push', name: 'Push', exercises: [], weekdays: [1, 4] },
        { id: 'pull', name: 'Pull', exercises: [], weekdays: [0] },
        { id: 'legs', name: 'Legs', exercises: [] },
    ],
};
const workout = (changes: Partial<Workout>): Workout =>
    ({ id: 'w', date: MONDAY, startedAt: '', endedAt: 'then', dayId: 'legs', dayName: 'Legs', exercises: [], ...changes });

describe('todaysTraining', () => {
    it('gives the day of the weekday, or the next one on a rest day, also over the end of the week', () => {
        expect(todaysTraining(split, [], null, MONDAY)).toMatchObject({ kind: 'planned', day: { id: 'push' } });
        expect(todaysTraining(split, [], null, FRIDAY)).toMatchObject({ kind: 'rest', next: { id: 'pull' }, nextWeekday: 0 });
    });

    it('puts the workout under way and the one done today before the plan', () => {
        const open = workout({ endedAt: null, dayName: 'Pull' });
        expect(todaysTraining(split, [open], open, MONDAY)).toEqual({ kind: 'underWay', name: 'Pull' });
        expect(todaysTraining(split, [workout({})], null, MONDAY)).toEqual({ kind: 'done', name: 'Legs', quickId: null });
        expect(todaysTraining(split, [workout({ date: '2026-12-20' })], null, MONDAY).kind).toBe('planned');
    });

    it('tells a missing plan from one without weekdays', () => {
        expect(todaysTraining(null, [], null, MONDAY).kind).toBe('none');
        expect(todaysTraining({ ...split, days: [] }, [], null, MONDAY).kind).toBe('none');
        expect(todaysTraining({ ...split, days: split.days.slice(2) }, [], null, MONDAY).kind).toBe('unassigned');
    });
});

it('lets two trainings share a weekday, and the day is done when both are', () => {
    const both = withDay(split, { id: 'legs', name: 'Legs', exercises: [], weekdays: [1] });
    expect(both.days.map(day => day.weekdays)).toEqual([[1, 4], [0], [1]]);
    expect(todaysTraining(both, [], null, MONDAY)).toMatchObject({ kind: 'planned', day: { id: 'push' }, done: 0, total: 2 });
    const one = [workout({ dayId: 'push', dayName: 'Push' })];
    expect(todaysTraining(both, one, null, MONDAY)).toMatchObject({ kind: 'planned', day: { id: 'legs' }, done: 1, total: 2 });
    expect(todaysTraining(both, [...one, workout({ id: 'w2' })], null, MONDAY)).toMatchObject({ kind: 'done', name: 'Legs' });
});

it('falls back to the first split when the chosen one is gone', () => {
    expect(activeSplitOf([split], 'deleted')).toBe(split);
    expect(activeSplitOf([], null)).toBeNull();
});
