import { cycleLength, keepRhythmToday, nextInRhythm, rhythmAhead, rhythmStart, rhythmStepOn, timesPerWeek, withRhythm, withRhythmStart, withRhythmStepOn } from './schedule';
import { todaysTraining } from './trainingWeek';
import type { TrainingDay, TrainingSplit, Workout } from './types';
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
// Push on the 21st, pull on the 22nd, legs on the 23rd, rest on the 24th.
const placed: TrainingSplit = { ...split, rhythmFrom: { date: '2026-12-21', dayId: 'push' } };
const stepsOf = (of: TrainingSplit, dates: string[]): string[] => dates.map(date => {
    const step = rhythmStepOn(of, date);
    return step ? `${step.day.id}${step.rest || ''}` : 'none';
});
const [push, pull, legs] = split.days as [TrainingDay, TrainingDay, TrainingDay];

describe('a rhythm', () => {
    it('goes by the calendar from where it was placed, forwards and backwards', () => {
        expect(stepsOf(placed, ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2027-01-01'])).toEqual(['push', 'pull', 'legs', 'legs1', 'push', 'legs1']);
        expect(stepsOf(placed, ['2026-12-20', '2026-12-19', '2026-12-16'])).toEqual(['legs1', 'legs', 'legs1']);
        expect(rhythmStepOn({ ...placed, days: [] }, '2026-12-21')).toBeNull();
    });

    it('starts with the first day when the plan was made, until it is placed', () => {
        expect(stepsOf({ ...split, createdAt: '2026-12-20T23:30:00.000Z' }, ['2026-12-20', '2026-12-21'])).toEqual(['push', 'pull']);
    });

    it('is moved by saying what a day is, also a rest day', () => {
        expect(stepsOf(withRhythmStepOn(placed, '2026-12-21', { day: legs, rest: 1 }), ['2026-12-21', '2026-12-22'])).toEqual(['legs1', 'push']);
        expect(stepsOf(withRhythmStepOn(placed, '2026-12-21', { day: pull, rest: 0 }), ['2026-12-21', '2026-12-22'])).toEqual(['pull', 'legs']);
    });

    it('finds the next training', () => {
        expect(nextInRhythm(placed, '2026-12-23')).toMatchObject({ day: { id: 'legs' }, date: '2026-12-23' });
        expect(nextInRhythm(placed, '2026-12-24')).toMatchObject({ day: { id: 'push' }, date: '2026-12-25' });
        expect(nextInRhythm({ ...placed, days: [] }, '2026-12-24')).toBeNull();
    });

    it('is what Start shows, whatever weekdays the days had and whatever was logged', () => {
        expect(todaysTraining(placed, [], null, '2026-12-22')).toMatchObject({ kind: 'planned', day: { id: 'pull' } });
        expect(todaysTraining(placed, [done('push', '2026-12-10')], null, '2026-12-24')).toMatchObject({ kind: 'rest', next: { id: 'push' }, nextWeekday: 5 });
        expect(todaysTraining(placed, [done('legs', '2026-12-22')], null, '2026-12-22').kind).toBe('done');
    });
});

describe('a change of the plan', () => {
    const TODAY = '2026-12-22';
    const changed = (days: TrainingDay[], today = TODAY): string[] => {
        const after = keepRhythmToday(placed, { ...placed, days }, today);
        return stepsOf(after, [today, '2026-12-25']);
    };

    it('leaves today what it is', () => {
        expect(changed([{ ...push, restAfter: 2 }, pull, legs])).toEqual(['pull', 'push']);
        expect(changed([pull, push, legs])[0]).toBe('pull');
        expect(changed([push, pull, legs], '2026-12-24')[0]).toBe('legs1');
        // Its rest day is gone, so today is the training itself.
        expect(changed([push, pull, { ...legs, restAfter: 0 }], '2026-12-24')[0]).toBe('legs');
    });

    it('gives the place of a deleted day to the next one', () => {
        expect(changed([push, legs])[0]).toBe('legs');
        expect(changed([push, pull], '2026-12-23')[0]).toBe('push');
    });

    it('starts a rhythm switched on today, unless it had a place', () => {
        const weekly = { ...split, rhythm: false };
        expect(stepsOf(keepRhythmToday(weekly, split, TODAY), [TODAY])).toEqual(['push']);
        expect(keepRhythmToday({ ...placed, rhythm: false }, placed, TODAY)).toBe(placed);
        expect(keepRhythmToday(split, weekly, TODAY)).toBe(weekly);
        expect(keepRhythmToday(null, { ...split, days: [] }, TODAY).rhythmFrom).toBeUndefined();
    });
});

describe('how often a day is trained', () => {
    const week = { ...split, rhythm: false };

    it('follows the length of the rhythm, or the weekdays', () => {
        expect(cycleLength(split)).toBe(4);
        expect(timesPerWeek(split, push)).toBe(1.75);
        expect(timesPerWeek(week, push)).toBe(2);
        expect(timesPerWeek(week, pull)).toBe(1);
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

describe('the start of a rhythm', () => {
    const [monday, tuesday, thursday] = ['2026-12-21', '2026-12-22', '2026-12-24'];

    it('is the day its present round began', () => {
        expect(rhythmStart(placed, monday)).toBe(monday);
        expect(rhythmStart(placed, thursday)).toBe(monday);
        expect(rhythmStart(placed, '2026-12-26')).toBe('2026-12-25');
        expect(rhythmStart({ ...placed, days: [] }, monday)).toBe(monday);
    });

    it('can be put on today or a day before, and goes on from there in both directions', () => {
        const today = withRhythmStart(placed, tuesday, tuesday);
        expect(today.rhythmFrom).toEqual({ date: tuesday, dayId: 'push' });
        expect(stepsOf(today, [monday, tuesday, thursday])).toEqual(['legs1', 'push', 'legs']);
        expect(stepsOf(withRhythmStart(placed, monday, tuesday), [tuesday])).toEqual(['pull']);
        expect(withRhythmStart({ ...placed, days: [] }, monday, monday).rhythmFrom).toEqual(placed.rhythmFrom);
    });

    it('can be a day to come: until then there is nothing', () => {
        const later = withRhythmStart(placed, thursday, monday);
        expect(stepsOf(later, [monday, '2026-12-23', thursday, '2026-12-25'])).toEqual(['none', 'none', 'push', 'pull']);
        expect(rhythmStart(later, monday)).toBe(thursday);
        // Also when the round is over before it begins.
        const far = withRhythmStart(placed, '2027-02-01', monday);
        expect(nextInRhythm(far, monday)).toMatchObject({ day: { id: 'push' }, date: '2027-02-01' });
        expect(todaysTraining(later, [], null, monday)).toMatchObject({ kind: 'rest', next: { id: 'push' } });
    });

    it('stays where it is when the plan changes before it, with whatever comes first then', () => {
        const later = withRhythmStart(placed, thursday, monday);
        const turned = keepRhythmToday(later, { ...later, days: [pull, push, legs] }, monday);
        expect(stepsOf(turned, ['2026-12-23', thursday])).toEqual(['none', 'pull']);
        // Once it runs, a change leaves today what it is.
        expect(keepRhythmToday(later, { ...later, days: [pull, push, legs] }, '2026-12-25').rhythmFrom).toEqual({ date: '2026-12-25', dayId: 'pull' });
    });

    it('shows the days ahead by the number of their day, not of their training', () => {
        const shared: TrainingSplit = { ...placed, days: [push, { ...pull, sameDay: true }, legs] };
        expect(rhythmAhead(shared, monday, 5)).toEqual([1, 2, null, 1, 2]);
    });
});
