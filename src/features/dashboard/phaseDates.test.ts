import { toLocalISODate } from '@core/utils/dates';
import { defaultPhaseRange, phaseProgress, readStoredDate, isPhaseRunning } from './phaseDates';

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

describe('isPhaseRunning', () => {
    const phase = { start: new Date(2026, 0, 1), end: new Date(2026, 2, 31, 0, 0) };

    it('runs until and including the end day, whatever the time of day', () => {
        expect(isPhaseRunning(phase, new Date(2026, 1, 15))).toBe(true);
        expect(isPhaseRunning(phase, new Date(2026, 2, 31, 23, 59))).toBe(true);
    });

    it('has ended from the day after the end date', () => {
        expect(isPhaseRunning(phase, new Date(2026, 3, 1, 0, 1))).toBe(false);
    });
});

