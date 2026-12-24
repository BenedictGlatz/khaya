import { cycleLength, nextInRhythm, timesPerWeek, withRhythm } from './schedule';
import { todaysTraining } from './trainingWeek';
import type { TrainingSplit, Workout } from './types';
import { weeklySets } from './weeklySets';

const exercises = [{ id: 'e', exerciseId: 'x', sets: 4, reps: 8, drops: 0 }];
const split: TrainingSplit = {
    id: 's', name: 'PPL', createdAt: '', rhythm: true, days: [
        { id: 'push', name: 'Push', exercises, weekdays: [1, 4] },
        { id: 'pull', name: 'Pull', exercises: [] },
        { id: 'legs', name: 'Legs', exercises: [], restAfter: 1 },
    ],
};
const done = (dayId: string, date: string): Workout => ({ id: date, date, startedAt: '', endedAt: 'then', dayId, dayName: dayId, exercises: [] });
const next = (workouts: Workout[], today: string) => {
    const found = nextInRhythm(split, workouts, today);
    return found && [found.day.id, found.date];
};

describe('a rhythm', () => {
    it('starts with the first day', () => {
        expect(next([], '2026-12-21')).toEqual(['push', '2026-12-21']);
        expect(nextInRhythm({ ...split, days: [] }, [], '2026-12-21')).toBeNull();
    });

    it('goes on with the next day, after the rest days, and starts over', () => {
        expect(next([done('push', '2026-12-21')], '2026-12-22')).toEqual(['pull', '2026-12-22']);
        expect(next([done('legs', '2026-12-30')], '2026-12-31')).toEqual(['push', '2027-01-01']);
    });

    it('waits for a training put off, and goes on from one out of turn', () => {
        expect(next([done('push', '2026-12-21')], '2026-12-25')).toEqual(['pull', '2026-12-25']);
        expect(next([done('legs', '2026-12-20'), done('pull', '2026-12-21')], '2026-12-22')).toEqual(['legs', '2026-12-22']);
    });

    it('leaves out workouts of other plans and the one under way', () => {
        const open = { ...done('pull', '2026-12-22'), endedAt: null };
        expect(next([done('push', '2026-12-21'), done('other', '2026-12-21'), open], '2026-12-22')).toEqual(['pull', '2026-12-22']);
    });

    it('is what Start shows, whatever weekdays the days had', () => {
        expect(todaysTraining(split, [done('push', '2026-12-20')], null, '2026-12-21')).toMatchObject({ kind: 'planned', day: { id: 'pull' } });
        expect(todaysTraining(split, [done('legs', '2026-12-20')], null, '2026-12-21')).toMatchObject({ kind: 'rest', next: { id: 'push' }, nextWeekday: 2 });
        expect(todaysTraining(split, [done('legs', '2026-12-21')], null, '2026-12-21').kind).toBe('done');
    });
});

describe('how often a day is trained', () => {
    const [push, pull] = split.days;
    const week = { ...split, rhythm: false };

    it('follows the length of the rhythm, or the weekdays', () => {
        expect(cycleLength(split)).toBe(4);
        expect(timesPerWeek(split, push!)).toBe(1.75);
        expect(timesPerWeek(week, push!)).toBe(2);
        expect(timesPerWeek(week, pull!)).toBe(1);
    });

    it('counts into the weekly sets', () => {
        const chest = (of: TrainingSplit) => weeklySets(of, () => ({ chest: 1 })).find(part => part.part === 'chest')?.sets;
        expect(chest(split)).toBe(7);
        expect(chest(week)).toBe(8);
    });
});

it('switches to a rhythm with a rest day at its end, unless rest days were set, and keeps the weekdays', () => {
    const plain = { ...split, rhythm: false, days: split.days.map(({ restAfter: _rest, ...day }) => day) };
    const switched = withRhythm(plain, true);
    expect(switched.days.map(day => day.restAfter)).toEqual([undefined, undefined, 1]);
    expect(switched.days[0]?.weekdays).toEqual([1, 4]);
    const own = { ...plain, days: plain.days.map(day => ({ ...day, restAfter: 0 })) };
    expect(withRhythm(own, true)).toEqual({ ...own, rhythm: true });
    expect(withRhythm(switched, false)).toEqual({ ...switched, rhythm: false });
});
