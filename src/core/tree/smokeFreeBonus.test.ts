import type { DailyData } from '@core/storage/types';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { smokeFreeBonus, smokeFreeDays } from './smokeFreeBonus';

const LAST = new Date(2027, 1, 10);
const day = (after: number): string => toLocalISODate(addDays(LAST, after));
const smoked = (count: number, missedPoints = 70): Record<string, DailyData> =>
    Object.fromEntries(Array.from({ length: count }, (_unused, back) => [day(-back), { smokeFree: false, missedPoints }]));

describe('the bonus after a smoke-free month (#568)', () => {
    it('gives back what the last month with smoking would have given', () => {
        expect(smokeFreeBonus(smoked(10), day(31))).toBe(700);
        // Not what lies before that month.
        expect(smokeFreeBonus(smoked(45), day(31))).toBe(30 * 70);
    });

    it('waits until thirty whole days are over, and begins anew with every day of smoking', () => {
        expect(smokeFreeDays(smoked(10), day(30))).toBe(29);
        expect(smokeFreeBonus(smoked(10), day(30))).toBeNull();
        expect(smokeFreeBonus({ ...smoked(10), [day(20)]: { smokeFree: false, missedPoints: 50 } }, day(31))).toBeNull();
    });

    it('is not spent on a few evenings, and never given to who did not smoke', () => {
        expect(smokeFreeBonus(smoked(3), day(60))).toBeNull();
        expect(smokeFreeBonus({ [day(0)]: { steps: 5 } }, day(60))).toBeNull();
        expect(smokeFreeDays({}, day(0))).toBeNull();
    });

    it('is nothing without points to give back, as from before the seed was planted', () => {
        expect(smokeFreeBonus(Object.fromEntries(Object.keys(smoked(10)).map(date => [date, { smokeFree: false }])), day(40))).toBeNull();
    });
});
