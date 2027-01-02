import { toLocalISODate } from '@core/utils/dates';
import { birthdayYears, pickerYears, setDatePart, notBefore } from './datePickerParts';

describe('setDatePart', () => {
    it('keeps the day inside a shorter month', () => {
        expect(toLocalISODate(setDatePart(new Date(2026, 0, 31), 'month', 1))).toBe('2026-02-28');
        expect(toLocalISODate(setDatePart(new Date(2024, 1, 29), 'year', 2025))).toBe('2025-02-28');
    });

    it('sets the day, month or year', () => {
        expect(toLocalISODate(setDatePart(new Date(2026, 3, 10), 'day', 2))).toBe('2026-04-02');
        expect(toLocalISODate(setDatePart(new Date(2026, 3, 10), 'month', 11))).toBe('2026-12-10');
        expect(toLocalISODate(setDatePart(new Date(2026, 3, 10), 'year', 2030))).toBe('2030-04-10');
    });

    it('does not change the date it is given', () => {
        const date = new Date(2026, 3, 10);
        setDatePart(date, 'day', 1);
        expect(date.getDate()).toBe(10);
    });
});

describe('pickerYears', () => {
    it('reaches two years back and seven ahead', () => {
        expect(pickerYears(new Date(2026, 0, 1), new Date(2026, 0, 1))).toEqual(
            [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
        );
    });

    it('widens to include a selected year outside that window', () => {
        const years = pickerYears(new Date(2020, 0, 1), new Date(2026, 0, 1));
        expect(years[0]).toBe(2020);
        expect(years[years.length - 1]).toBe(2033);
    });
});

describe('birthdayYears', () => {
    it('runs from this year back over the span, newest first', () => {
        expect(birthdayYears(new Date(2026, 5, 1), 3)).toEqual([2026, 2025, 2024, 2023]);
    });
});

describe('notBefore', () => {
    it('turns an earlier date to the first one allowed', () => {
        const earliest = new Date(2027, 0, 2, 18);
        expect(notBefore(new Date(2027, 0, 1), earliest)).toBe(earliest);
        const sameDay = new Date(2027, 0, 2, 8);
        expect(notBefore(sameDay, earliest)).toBe(sameDay);
        expect(notBefore(new Date(2020, 0, 1), undefined).getFullYear()).toBe(2020);
    });
});
