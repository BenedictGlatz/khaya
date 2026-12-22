import { startOfWeek } from '@core/utils/dates';
import { buildWeek, positionOf } from './plannerWeek';
import { toLocalISODate } from '@core/utils/dates';

// Sunday 13 December 2026, late in the evening.
const today = new Date(2026, 11, 13, 23, 30);

describe('startOfWeek', () => {
    it('goes back to the chosen first weekday', () => {
        expect(toLocalISODate(startOfWeek(today, 1))).toBe('2026-12-07');
        expect(toLocalISODate(startOfWeek(today, 0))).toBe('2026-12-13');
        expect(toLocalISODate(startOfWeek(today, 6))).toBe('2026-12-12');
    });
});

describe('buildWeek', () => {
    it('lists seven local days from the week start', () => {
        const week = buildWeek(1, 0, today);
        expect(week.map(day => day.date)).toEqual([
            '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13',
        ]);
        expect(week[0]?.weekday).toBe(1);
        expect(week[6]?.isToday).toBe(true);
    });

    it('stays on the local day shortly after midnight', () => {
        const justAfterMidnight = new Date(2026, 11, 14, 0, 15);
        expect(buildWeek(1, 0, justAfterMidnight).find(day => day.isToday)?.date).toBe('2026-12-14');
    });

    it('moves whole weeks and crosses the year end', () => {
        const nextWeek = buildWeek(1, 3, today);
        expect(nextWeek[0]?.date).toBe('2026-12-28');
        expect(nextWeek[6]).toMatchObject({ date: '2027-01-03', year: 2027, monthIndex: 0, dayNumber: 3 });
        expect(buildWeek(1, -1, today)[0]?.date).toBe('2026-11-30');
    });
});

describe('positionOf', () => {
    it('finds the week offset and the day within it', () => {
        expect(positionOf('2026-12-13', 1, today)).toEqual({ weekOffset: 0, dayIndex: 6 });
        expect(positionOf('2026-12-14', 1, today)).toEqual({ weekOffset: 1, dayIndex: 0 });
        expect(positionOf('2026-11-30', 1, today)).toEqual({ weekOffset: -1, dayIndex: 0 });
        expect(positionOf('2027-02-03', 1, today)).toEqual({ weekOffset: 8, dayIndex: 2 });
    });

    it('agrees with buildWeek for any first weekday', () => {
        for (let weekStartDay = 0; weekStartDay < 7; weekStartDay += 1) {
            const { weekOffset, dayIndex } = positionOf('2027-01-20', weekStartDay, today);
            expect(buildWeek(weekStartDay, weekOffset, today)[dayIndex]?.date).toBe('2027-01-20');
        }
    });
});
