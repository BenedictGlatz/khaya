import { toLocalISODate } from '@core/utils/dates';
import { defaultPhaseRange, phaseDay, phaseRemainder, readStoredDate, isPhaseRunning } from './phaseDates';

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

describe('phaseDay', () => {
    const range = { start: new Date(2026, 0, 1), end: new Date(2026, 0, 10) };

    it('counts the start day as day 1, of all days including the end day', () => {
        expect(phaseDay(range, new Date(2026, 0, 1, 18))).toEqual({ day: 1, total: 10, done: false, progress: 0 });
        expect(phaseDay(range, new Date(2026, 0, 4)).day).toBe(4);
    });

    it('is done on the end day and stays there after it', () => {
        expect(phaseDay(range, new Date(2026, 0, 10))).toEqual({ day: 10, total: 10, done: true, progress: 1 });
        expect(phaseDay(range, new Date(2026, 1, 1)).day).toBe(10);
    });

    it('is day 0 before the start', () => {
        expect(phaseDay(range, new Date(2025, 11, 30))).toEqual({ day: 0, total: 10, done: false, progress: 0 });
    });

    it('treats a reversed or one-day range as one day', () => {
        expect(phaseDay({ start: range.end, end: range.start }, range.end).total).toBe(1);
        expect(phaseDay({ start: range.start, end: range.start }, range.start)).toEqual({ day: 1, total: 1, done: true, progress: 1 });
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


describe('phaseRemainder', () => {
    const phase = { start: new Date(2026, 1, 1, 8), end: new Date(2026, 1, 10, 8) };

    it('counts the days after today, whatever the time of day', () => {
        expect(phaseRemainder(phase, new Date(2026, 1, 1, 23))).toEqual({ kind: 'running', daysLeft: 9 });
        expect(phaseRemainder(phase, new Date(2026, 1, 9, 1))).toEqual({ kind: 'running', daysLeft: 1 });
    });

    it('knows the days before it, its last one and those after it', () => {
        expect(phaseRemainder(phase, new Date(2026, 0, 31))).toEqual({ kind: 'notStarted' });
        expect(phaseRemainder(phase, new Date(2026, 1, 10, 22))).toEqual({ kind: 'lastDay' });
        expect(phaseRemainder(phase, new Date(2026, 1, 13))).toEqual({ kind: 'over', daysOver: 3 });
    });
});
