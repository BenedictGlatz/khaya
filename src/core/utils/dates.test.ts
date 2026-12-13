import { parseBirthday, addDays, daysBetween, daysInMonth, formatDayMonthYear, fromLocalISODate, toLocalISODate, toWeekStartDay } from './dates';

describe('toLocalISODate', () => {
    it('names the local calendar day, also just before midnight', () => {
        expect(toLocalISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
        expect(toLocalISODate(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31');
    });
});

describe('fromLocalISODate', () => {
    it('gives local midnight of the day', () => {
        const date = fromLocalISODate('2026-03-09');
        expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 2, 9, 0]);
    });

    it('round-trips with toLocalISODate', () => {
        expect(toLocalISODate(fromLocalISODate('2024-02-29'))).toBe('2024-02-29');
    });
});

describe('formatDayMonthYear', () => {
    it('pads day and month and takes a separator', () => {
        expect(formatDayMonthYear(new Date(2026, 2, 5))).toBe('05.03.2026');
        expect(formatDayMonthYear(new Date(2026, 10, 15), '/')).toBe('15/11/2026');
    });
});

describe('daysInMonth', () => {
    it('knows short months and leap years', () => {
        expect(daysInMonth(2026, 1)).toBe(28);
        expect(daysInMonth(2024, 1)).toBe(29);
        expect(daysInMonth(2026, 3)).toBe(30);
        expect(daysInMonth(2026, 11)).toBe(31);
    });
});

describe('addDays and daysBetween', () => {
    it('cross month and year ends', () => {
        expect(toLocalISODate(addDays(new Date(2026, 11, 30), 3))).toBe('2027-01-02');
        expect(daysBetween(new Date(2026, 11, 30, 22), new Date(2027, 0, 2, 1))).toBe(3);
        expect(daysBetween(new Date(2026, 0, 10), new Date(2026, 0, 3))).toBe(-7);
    });
});

describe('toWeekStartDay', () => {
    it('keeps a weekday number and falls back to Monday otherwise', () => {
        expect(toWeekStartDay(0)).toBe(0);
        expect(toWeekStartDay('6')).toBe(6);
        expect(toWeekStartDay(7)).toBe(1);
        expect(toWeekStartDay(undefined)).toBe(1);
        expect(toWeekStartDay(null)).toBe(1);
        expect(toWeekStartDay(2.5)).toBe(1);
    });
});

describe('parseBirthday', () => {
    it('reads the stored YYYY-MM-DD as local midnight', () => {
        expect(parseBirthday('1995-12-24')).toEqual(new Date(1995, 11, 24));
    });

    it('reads DD.MM.YYYY, as older versions stored what was typed', () => {
        expect(parseBirthday('24.12.1995')).toEqual(new Date(1995, 11, 24));
        expect(parseBirthday(' 4.3.1990 ')).toEqual(new Date(1990, 2, 4));
    });

    it('gives null for nothing, other text or a day that does not exist', () => {
        expect(parseBirthday(null)).toBeNull();
        expect(parseBirthday('')).toBeNull();
        expect(parseBirthday('Christmas')).toBeNull();
        expect(parseBirthday('31.02.1995')).toBeNull();
    });
});
