import type { SleepNight } from '@core/utils/sleep';
import { shareOut } from './scoreParts';
import { TRAINING_DAY as TODAY, daysBefore, sameNights } from './scoreExamples.test-helper';
import { durationShare, sleepResult } from './sleepScore';
import type { Nights } from './sleepScore';

const NIGHT: SleepNight = { asleep: '23:00', awake: '07:00' };
const pointsOf = (nights: Nights | null, age: number | null = 30): { isCounted?: boolean; parts: number[] } => {
    const [sleep] = shareOut([sleepResult(TODAY, nights, age)], 200);
    return { isCounted: sleep?.isCounted, parts: (sleep?.parts ?? []).map(({ points }) => points) };
};

describe('durationShare', () => {
    it('gives everything for 7 to 9 hours, and less on both sides', () => {
        expect([3, 4, 5.5, 7, 9, 10.5, 12].map(hours => durationShare(hours * 60, null))).toEqual([0, 0, 0.5, 1, 1, 0.5, 0]);
    });

    it('asks for an hour more below 18', () => {
        expect([5, 8, 10].map(hours => durationShare(hours * 60, 16))).toEqual([0, 1, 1]);
    });
});

describe('sleepResult', () => {
    it('gives 12 points for regular times and 8 for the duration', () => {
        expect(pointsOf(sameNights(TODAY, NIGHT)).parts).toEqual([12, 8]);
        expect(pointsOf(sameNights(TODAY, { asleep: '03:00', awake: '07:00' })).parts).toEqual([12, 0]);
    });

    it('gives nothing for very irregular times', () => {
        const nights = { ...sameNights(TODAY, NIGHT) };
        for (const ago of [1, 3, 5]) nights[daysBefore(TODAY, ago)] = { asleep: '05:00', awake: '13:00' };
        expect(pointsOf(nights).parts).toEqual([0, 8]);
    });

    it('goes by the length alone in the first two nights', () => {
        expect(pointsOf({ [TODAY]: NIGHT, [daysBefore(TODAY, 1)]: { asleep: '03:00', awake: '05:00' } }).parts).toEqual([0, 20]);
    });

    it('takes the average of the other nights for one that is missing', () => {
        const nights: Nights = { ...sameNights(TODAY, { asleep: '23:00', awake: '04:30' }), [TODAY]: null };
        expect(pointsOf(nights).parts).toEqual([12, 4]);
    });

    it('is not counted when switched off, or without a night in a week', () => {
        expect(pointsOf(null).isCounted).toBe(false);
        expect(pointsOf({ [daysBefore(TODAY, 7)]: NIGHT }).isCounted).toBe(false);
    });
});
