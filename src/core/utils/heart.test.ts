import { addDays, fromLocalISODate, toLocalISODate } from './dates';
import { heartShare, heartSummary, parsePulse, readHeartDay, takeHealthHeart } from './heart';
import type { HeartDay } from './heart';

const TODAY = '2026-12-31';
const back = (days: number): string => toLocalISODate(addDays(fromLocalISODate(TODAY), -days));
const day = (values: Partial<HeartDay>): HeartDay => ({ sleepPulse: null, restingPulse: null, cardio: null, ...values });
// The same value on each of some days, the first `from` days ago.
const daysWith = (from: number, count: number, values: Partial<HeartDay>): Record<string, HeartDay> =>
    Object.fromEntries(Array.from({ length: count }, (_unused, index) => [back(from + index), day(values)]));

describe('the heart (#556)', () => {
    it('reads a day, without nonsense', () => {
        expect(readHeartDay({ healthPulse: 56, restingPulse: 'low', healthCardio: 5 })).toEqual({ sleepPulse: 56, restingPulse: null, cardio: null });
        expect(readHeartDay(undefined)).toEqual(day({}));
        expect([' 62 ', '6', '620', '6x', ''].map(parsePulse)).toEqual([62, null, null, null, null]);
    });

    it('takes over from Apple Health only what is new', () => {
        expect(takeHealthHeart({ healthPulse: 56 }, { date: TODAY, pulse: 56, cardio: 44 })).toEqual({ healthCardio: 44 });
        expect(takeHealthHeart({ healthPulse: 56 }, { date: TODAY, pulse: 56 })).toBeNull();
        expect(takeHealthHeart(undefined, { date: TODAY, pulse: 900 })).toBeNull();
    });

    it('measures for four weeks before it names a level', () => {
        expect(heartSummary({}, TODAY)).toMatchObject({ level: 'none', pulse: null, cardio: null });
        expect(heartSummary(daysWith(0, 1, { sleepPulse: 70 }), TODAY)).toMatchObject({ level: 'measuring', week: 1, pulse: 70 });
        expect(heartSummary(daysWith(0, 27, { sleepPulse: 70 }), TODAY)).toMatchObject({ level: 'measuring', week: 4 });
        expect(heartSummary(daysWith(0, 28, { sleepPulse: 70 }), TODAY)).toMatchObject({ level: 'high' });
        // Nothing in the last four weeks.
        expect(heartSummary(daysWith(28, 20, { sleepPulse: 50 }), TODAY).level).toBe('none');
    });

    it('has a range for each kind of pulse, and never mixes them', () => {
        expect(heartSummary(daysWith(0, 30, { sleepPulse: 60 }), TODAY)).toMatchObject({ level: 'good', kind: 'asleep' });
        expect(heartSummary(daysWith(0, 30, { sleepPulse: 61, restingPulse: 50 }), TODAY)).toMatchObject({ level: 'high', pulse: 61 });
        expect(heartSummary(daysWith(0, 30, { restingPulse: 69 }), TODAY)).toMatchObject({ level: 'good', kind: 'resting' });
        expect(heartSummary(daysWith(0, 30, { restingPulse: 70 }), TODAY).level).toBe('high');
    });

    it('draws the line by weeks, and compares the fitness with the oldest estimate', () => {
        const summary = heartSummary({ ...daysWith(0, 7, { sleepPulse: 56 }), ...daysWith(14, 7, { sleepPulse: 60 }), [back(3)]: day({ sleepPulse: 56, cardio: 44.2 }), [back(73)]: day({ cardio: 41.8 }) }, TODAY);
        expect(summary.weeks).toEqual([null, null, null, null, null, 60, null, 56]);
        expect(summary.cardio).toEqual({ value: 44, change: 2, weeks: 10 });
    });

    it('gives the points for the effort too', () => {
        expect([heartShare('none', true), heartShare('measuring', false), heartShare('good', false), heartShare('high', true), heartShare('high', false)])
            .toEqual([null, 1, 1, 1, 0]);
    });
});
