import { toLocalISODate } from '@core/utils/dates';
import { defaultPhaseRange, phaseProgress, pickerYears, readStoredDate, setDatePart } from './phaseDates';

describe('defaultPhaseRange', () => {
    it('starts today and runs twelve weeks', () => {
        const range = defaultPhaseRange(new Date(2026, 11, 13));
        expect(toLocalISODate(range.start)).toBe('2026-12-13');
        expect(toLocalISODate(range.end)).toBe('2027-03-07');
    });
});

describe('readStoredDate', () => {
    const fallback = new Date(2026, 0, 1);

    it('reads an ISO string', () => {
        expect(readStoredDate('2026-05-01T00:00:00.000Z', fallback).getTime()).toBe(Date.parse('2026-05-01T00:00:00.000Z'));
    });

    it('falls back for anything that is not a date', () => {
        expect(readStoredDate(undefined, fallback)).toBe(fallback);
        expect(readStoredDate('soon', fallback)).toBe(fallback);
        expect(readStoredDate(42, fallback)).toBe(fallback);
    });
});

describe('phaseProgress', () => {
    const range = { start: new Date(2026, 0, 1), end: new Date(2026, 0, 11) };

    it('measures how far through the range a moment is', () => {
        expect(phaseProgress(range, new Date(2026, 0, 6))).toBeCloseTo(0.5);
    });

    it('stays between 0 and 1', () => {
        expect(phaseProgress(range, new Date(2025, 11, 1))).toBe(0);
        expect(phaseProgress(range, new Date(2026, 5, 1))).toBe(1);
    });

    it('is 0 for an empty or reversed range instead of NaN', () => {
        expect(phaseProgress({ start: range.end, end: range.start }, new Date(2026, 0, 6))).toBe(0);
        expect(phaseProgress({ start: range.start, end: range.start }, new Date(2026, 0, 6))).toBe(0);
    });
});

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
