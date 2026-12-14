/**
 * The goal phase's date range: its defaults and how far through it today is.
 */
import { addDays, toLocalISODate } from '@core/utils/dates';

/** A new phase runs twelve weeks unless the user picks other dates. */
export const DEFAULT_PHASE_LENGTH_DAYS = 84;

/** A phase's first and last day. */
export interface PhaseRange {
    start: Date;
    end: Date;
}

/**
 * The range a phase gets when none is stored: from today, twelve weeks long.
 * @param today - The current date
 * @returns The default range
 */
export const defaultPhaseRange = (today: Date): PhaseRange => ({
    start: today,
    end: addDays(today, DEFAULT_PHASE_LENGTH_DAYS),
});

/**
 * Reads a stored date, falling back when it is missing or not a date.
 * @param stored - What the settings hold, usually an ISO string
 * @param fallback - The date to use instead
 * @returns A valid date
 */
export const readStoredDate = (stored: unknown, fallback: Date): Date => {
    if (typeof stored !== 'string' && !(stored instanceof Date)) return fallback;
    const date = new Date(stored);
    return Number.isNaN(date.getTime()) ? fallback : date;
};

/**
 * How far through the phase a moment is.
 * @param range - The phase's start and end
 * @param now - The moment to measure
 * @returns 0 before the start, 1 after the end; 0 for an empty or reversed range
 */
export const phaseProgress = (range: PhaseRange, now: Date): number => {
    const total = range.end.getTime() - range.start.getTime();
    if (total <= 0) return 0;
    const elapsed = now.getTime() - range.start.getTime();
    return Math.max(0, Math.min(1, elapsed / total));
};

/**
 * Whether a phase still runs on a day: until and including its end date.
 * Compared as calendar days, so the end day itself still counts.
 * @param range - The phase's start and end
 * @param today - The day to check
 * @returns True until the end date has passed
 */
export const isPhaseRunning = (range: PhaseRange, today: Date): boolean =>
    toLocalISODate(today) <= toLocalISODate(range.end);
