import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { activeRefeedDays, addRefeed, canTakeRefeedDay, canTakeRefeedWeek, normalizeRefeedDays, refeedBalance, refeedChoices } from './refeed';
import type { RefeedPlan } from './refeed';

const START = '2026-10-01';
// The cut's day by number; 0 is its first day.
const day = (number: number): string => toLocalISODate(addDays(fromLocalISODate(START), number));
const plan = (today: number, days: number[] = [], end = 200): RefeedPlan => ({ start: START, end: day(end), today: day(today), days: days.map(day) });

describe('refeedBalance', () => {
    it('earns two days after every fourteen days of cut', () => {
        expect(refeedBalance(plan(0))).toMatchObject({ saved: 0, cutDaysUntilNext: 14 });
        expect(refeedBalance(plan(13))).toMatchObject({ saved: 0, cutDaysUntilNext: 1 });
        expect(refeedBalance(plan(14))).toMatchObject({ saved: 2, cutDaysUntilNext: 14 });
    });

    it('saves up to seven, after eight weeks', () => {
        expect(refeedBalance(plan(55)).saved).toBe(6);
        expect(refeedBalance(plan(56))).toMatchObject({ saved: 7, isFull: true });
        expect(refeedBalance(plan(150)).saved).toBe(7);
    });

    it('does not count refeed days towards the next', () => {
        expect(refeedBalance(plan(28, [14, 15]))).toMatchObject({ saved: 0, cutDaysUntilNext: 2 });
        expect(refeedBalance(plan(30, [14, 15])).saved).toBe(2);
    });

    it('takes planned days off what is free, today included', () => {
        expect(refeedBalance(plan(14, [14]))).toMatchObject({ saved: 1, planned: [day(14)], isRefeedToday: true });
        expect(refeedBalance(plan(14, [16, 17]))).toMatchObject({ saved: 0, isRefeedToday: false });
    });

    it('has nothing before the cut starts', () => {
        expect(refeedBalance(plan(-3))).toMatchObject({ saved: 0, cutDaysUntilNext: 14 });
    });
});

describe('canTakeRefeedDay', () => {
    it('needs a saved day, also one earned by then', () => {
        expect(canTakeRefeedDay(plan(10), day(13))).toBe(false);
        expect(canTakeRefeedDay(plan(10), day(14))).toBe(true);
    });

    it('allows two in any seven days, however many are saved', () => {
        expect(canTakeRefeedDay(plan(56, [57]), day(58))).toBe(true);
        expect(canTakeRefeedDay(plan(56, [57, 58]), day(60))).toBe(false);
        expect(canTakeRefeedDay(plan(56, [57, 58]), day(63))).toBe(false);
        expect(canTakeRefeedDay(plan(56, [57, 58]), day(64))).toBe(true);
    });

    it('does not take a day an already planned one needs', () => {
        expect(canTakeRefeedDay(plan(14, [22, 23]), day(14))).toBe(false);
    });

    it('stays within the cut and out of the past', () => {
        expect(canTakeRefeedDay(plan(20), day(19))).toBe(false);
        expect(canTakeRefeedDay(plan(20, [], 22), day(23))).toBe(false);
        // A cut that runs past its end date goes on.
        expect(canTakeRefeedDay(plan(20, [], 18), day(23))).toBe(true);
    });
});

describe('canTakeRefeedWeek', () => {
    it('needs seven saved days', () => {
        expect(canTakeRefeedWeek(plan(50), day(55))).toBe(false);
        expect(canTakeRefeedWeek(plan(50), day(56))).toBe(true);
        expect(canTakeRefeedWeek(plan(56, [57]), day(58))).toBe(false);
        expect(canTakeRefeedWeek(plan(56, [], 60), day(56))).toBe(false);
    });

    it('uses them all up', () => {
        const days = addRefeed([], day(56), true);
        expect(days).toHaveLength(7);
        expect(refeedBalance({ ...plan(63), days })).toMatchObject({ saved: 0, cutDaysUntilNext: 14 });
    });
});

describe('stored days', () => {
    it('keeps only dates, each once and in order', () => {
        expect(normalizeRefeedDays([day(3), 'x', 4, day(1), day(3)])).toEqual([day(1), day(3)]);
        expect(normalizeRefeedDays(null)).toEqual([]);
    });

    it('count only in a cut and while switched on', () => {
        const settings = { goalPhase: 'cut', refeedOn: true, refeedDays: [START] };
        expect(activeRefeedDays(settings)).toEqual([START]);
        expect(activeRefeedDays({ ...settings, refeedOn: false })).toEqual([]);
        expect(activeRefeedDays({ ...settings, goalPhase: 'bulk' })).toEqual([]);
    });

    it('offers the next two weeks', () => {
        const choices = refeedChoices(plan(14, [15]));
        expect(choices).toHaveLength(14);
        expect(choices[1]).toMatchObject({ date: day(15), taken: true, canTakeDay: false });
        expect(choices[2]).toMatchObject({ taken: false, canTakeDay: true, canTakeWeek: false });
    });
});
