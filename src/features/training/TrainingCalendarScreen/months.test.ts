import { monthOf, monthsFrom } from '@core/utils/months';
import { firstMonth } from './months';

describe('the months of the calendar', () => {
    it('turn over the end of a year, also from the last of a long month', () => {
        expect(monthsFrom('2026-12-31', 1)).toBe('2027-01-01');
        expect(monthsFrom('2026-03-31', -1)).toBe('2026-02-01');
        expect(monthOf('2026-12-22')).toBe('2026-12-01');
    });

    it('begin with the first training, or with this month without one', () => {
        expect(firstMonth([{ date: '2026-11-03' }, { date: '2026-10-30' }], '2026-12-22')).toBe('2026-10-01');
        expect(firstMonth([], '2026-12-22')).toBe('2026-12-01');
    });
});
