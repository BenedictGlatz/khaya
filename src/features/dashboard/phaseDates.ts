/**
 * The goal phase's date range: its defaults, how far through it today is, and
 * the arithmetic behind the day / month / year picker.
 */
import { addDays, daysInMonth } from '@core/utils/dates';

/** A new phase runs twelve weeks unless the user picks other dates. */
export const DEFAULT_PHASE_LENGTH_DAYS = 84;

// The year column of the date picker reaches this far around the current year.
const PICKER_YEARS_BEFORE = 2;
const PICKER_YEARS_AFTER = 7;

/** A phase's first and last day. */
export interface PhaseRange {
    start: Date;
    end: Date;
}

/** The part of a date one picker column changes. */
export type DatePart = 'day' | 'month' | 'year';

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
 * Changes one part of a date. The day is kept inside the month, so moving
 * 31 January to February gives the 28th or 29th instead of a day in March.
 * @param date - The date to change
 * @param part - Which part to set
 * @param value - Day of month (1-based), month index (0 = January) or full year
 * @returns A new date
 */
export const setDatePart = (date: Date, part: DatePart, value: number): Date => {
    const year = part === 'year' ? value : date.getFullYear();
    const month = part === 'month' ? value : date.getMonth();
    const wantedDay = part === 'day' ? value : date.getDate();
    const day = Math.min(wantedDay, daysInMonth(year, month));
    return new Date(year, month, day, date.getHours(), date.getMinutes());
};

/**
 * The years the picker offers: a few around today, widened to include the selected one.
 * @param selected - The date being edited
 * @param today - The current date
 * @returns Consecutive years, ascending
 */
export const pickerYears = (selected: Date, today: Date): number[] => {
    const first = Math.min(today.getFullYear() - PICKER_YEARS_BEFORE, selected.getFullYear());
    const last = Math.max(today.getFullYear() + PICKER_YEARS_AFTER, selected.getFullYear());
    const years: number[] = [];
    for (let year = first; year <= last; year += 1) {
        years.push(year);
    }
    return years;
};
