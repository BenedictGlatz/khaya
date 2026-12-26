import { copyDay, copySplit, trainingDayCount, withDayAdded, withDayMoved, withDayShared, withRestDays, withoutDay } from './planEdits';
import { withSameDay } from './dayPlan';
import type { TrainingDay, TrainingSplit } from './types';

const day = (id: string, more: Partial<TrainingDay> = {}): TrainingDay => ({ id, name: id, exercises: [], ...more });
const plan = (...days: TrainingDay[]): TrainingSplit => ({ id: 'p', name: 'Plan', createdAt: '2026-12-01', rhythm: true, days });
// A rhythm in short: days apart by spaces, trainings of one day joined, rest days as dashes.
const short = ({ days }: TrainingSplit): string => days.reduce((text, { id, sameDay, restAfter }, index) => {
    const before = days.slice(0, index).reverse().find(other => !other.sameDay);
    return `${text}${sameDay ? '+' : `${'-'.repeat(before?.restAfter ?? 0)}${index > 0 ? ' ' : ''}`}${id}${sameDay && restAfter ? '!' : ''}`;
}, '') + '-'.repeat([...days].reverse().find(other => !other.sameDay)?.restAfter ?? 0);
// a, then b with c on the same day and a rest day, then d.
const rhythm = plan(day('a'), day('b', { restAfter: 1 }), day('c', { sameDay: true }), day('d', { restAfter: 2 }));

describe('trainingDayCount', () => {
    it('counts days, not trainings', () => {
        expect(trainingDayCount(rhythm)).toBe(3);
        expect(trainingDayCount({ days: [day('a', { weekdays: [1, 4] }), day('b', { weekdays: [4] })] })).toBe(2);
        expect(trainingDayCount({ days: [day('a'), day('b')] })).toBe(2);
        expect(trainingDayCount({ days: [] })).toBe(0);
    });
});

describe('copies', () => {
    const entry = { id: 'e', exerciseId: 'squat', sets: 3, reps: 8, drops: 0 };

    it('gives a training and its exercises ids of their own, and no weekday', () => {
        const copy = copyDay(day('a', { exercises: [entry], weekdays: [1], restAfter: 1 }), 'a (copy)');
        expect(copy).toEqual({ id: expect.any(String), name: 'a (copy)', exercises: [{ ...entry, id: expect.any(String) }] });
        expect([copy.id, copy.exercises[0]?.id]).not.toEqual(['a', 'e']);
    });

    it('copies a plan with its weekdays, their order and the rhythm, all pointing to the copies', () => {
        const source: TrainingSplit = { ...plan(day('a', { weekdays: [1], restAfter: 1 }), day('b', { weekdays: [1] })), unitOrder: { 1: ['b', 'a'] }, rhythmFrom: { date: '2026-12-01', dayId: 'b' } };
        const copy = copySplit(source, 'Copy');
        const [a, b] = copy.days;
        expect(copy.id).not.toBe('p');
        expect([a?.weekdays, a?.restAfter, a?.id === 'a']).toEqual([[1], 1, false]);
        expect(copy.unitOrder).toEqual({ 1: [b?.id, a?.id] });
        expect(copy.rhythmFrom?.dayId).toBe(b?.id);
    });
});

describe('withoutDay', () => {
    it('hands the lead and the rest days to the next training of the day', () => {
        expect(short(rhythm)).toBe('a b+c- d--');
        expect(short(withoutDay(rhythm, 'b'))).toBe('a c- d--');
        expect(short(withoutDay(rhythm, 'c'))).toBe('a b- d--');
        expect(short(withoutDay(rhythm, 'd'))).toBe('a b+c-');
    });

    it('never leaves the first training of a plan on the day of one before it', () => {
        const left = withoutDay(plan(day('a'), day('b', { sameDay: true })), 'a');
        expect(left.days).toEqual([day('b')]);
    });

    it('takes it out of the order of the weekdays', () => {
        expect(withoutDay({ ...rhythm, unitOrder: { 2: ['b', 'c'] } }, 'b').unitOrder).toEqual({ 2: ['c'] });
    });
});

describe('withDayMoved', () => {
    it('moves a day of its own with its rest days', () => {
        expect(short(withDayMoved(rhythm, 3, 0))).toBe('d-- a b+c-');
        expect(short(withDayMoved(rhythm, 0, 3))).toBe('b+c- d-- a');
    });

    it('joins a day when dropped between its trainings, unless it is full', () => {
        expect(short(withDayMoved(rhythm, 3, 2))).toBe('a b+d+c--');
        expect(short(withDayMoved(rhythm, 0, 1))).toBe('b+a+c- d--');
        const full = plan(day('a'), day('b', { sameDay: true }), day('c', { sameDay: true }), day('d', { sameDay: true }), day('e'));
        expect(short(withDayMoved(full, 4, 2))).toBe('a+b+c+d e');
    });

    it('changes the order within a day, whose rest days stay', () => {
        expect(short(withDayMoved(rhythm, 1, 2))).toBe('a c+b- d--');
        expect(short(withDayMoved(rhythm, 2, 1))).toBe('a c+b- d--');
    });

    it('gives a training a day of its own beyond that day', () => {
        expect(short(withDayMoved(rhythm, 2, 3))).toBe('a b- d-- c');
        expect(short(withDayMoved(rhythm, 1, 0))).toBe('b a c- d--');
        expect(withDayMoved(rhythm, 2, 0).days[0]).toEqual(day('c'));
    });

    it('leaves the plan alone when nothing moves', () => {
        expect(withDayMoved(rhythm, 1, 1)).toBe(rhythm);
        expect(withDayMoved(rhythm, 1, 9)).toBe(rhythm);
    });
});

describe('withRestDays', () => {
    it('stays between none and six', () => {
        expect(short(withRestDays(rhythm, 'a', 1))).toBe('a- b+c- d--');
        expect(short(withRestDays(rhythm, 'b', -1))).toBe('a b+c d--');
        expect(short(withRestDays(rhythm, 'a', -1))).toBe('a b+c- d--');
        expect(withRestDays(rhythm, 'd', 9).days[3]?.restAfter).toBe(6);
    });
});

describe('withDayShared and withDayAdded', () => {
    it('puts a training onto a day, and takes it off again onto the next one', () => {
        const shared = withDayShared(rhythm, 'b', 'a', true);
        expect(short(shared)).toBe('b+c+a- d--');
        expect(short(withDayShared(shared, 'b', 'c', false))).toBe('b+a- c d--');
        // The first one taken off leaves its day to the next.
        expect(short(withDayShared(rhythm, 'b', 'b', false))).toBe('a c- b d--');
    });

    it('keeps a day from being emptied or overfilled', () => {
        expect(withDayShared(rhythm, 'a', 'a', false)).toBe(rhythm);
        const full = plan(day('a'), day('b', { sameDay: true }), day('c', { sameDay: true }), day('d', { sameDay: true }), day('e'));
        expect(withDayShared(full, 'a', 'e', true)).toBe(full);
    });

    it('adds a new training to a day, as withSameDay would', () => {
        const added = withDayAdded(rhythm, 'd', day('n'));
        expect(short(added)).toBe('a b+c- d+n--');
        expect(added).toEqual(withSameDay({ ...rhythm, days: [...rhythm.days, day('n')] }, 'n', true));
    });
});
