/**
 * The arithmetic behind the day / month / year picker, free of React.
 */
import { daysInMonth, toLocalISODate } from '@core/utils/dates';

// Without a year list of its own, the year column reaches this far around the current year.
const PICKER_YEARS_BEFORE = 2;
const PICKER_YEARS_AFTER = 7;

/** The part of a date one picker column changes. */
export type DatePart = 'day' | 'month' | 'year';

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
 * Keeps a picked date from lying before the earliest one allowed.
 * @param date - The date picked
 * @param earliest - The first day allowed, or undefined for any
 * @returns The date, or the earliest one in its place
 */
export const notBefore = (date: Date, earliest: Date | undefined): Date =>
    (earliest && toLocalISODate(date) < toLocalISODate(earliest) ? earliest : date);

/**
 * The years the picker offers by default: a few around today, widened to include the selected one.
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

/**
 * The years a birthday can fall in: this year and the given number before it,
 * newest first, since recent years are the likelier ones to scroll to.
 * @param today - The current date
 * @param span - How many years back the list reaches
 * @returns Consecutive years, descending
 */
export const birthdayYears = (today: Date, span: number): number[] => {
    const years: number[] = [];
    for (let year = today.getFullYear(); year >= today.getFullYear() - span; year -= 1) {
        years.push(year);
    }
    return years;
};
