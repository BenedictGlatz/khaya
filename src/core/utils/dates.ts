/**
 * Calendar-date helpers that stay in the device's time zone.
 *
 * `Date.toISOString()` converts to UTC first, so around midnight it names
 * yesterday or tomorrow. Every "which day is it" question goes through these
 * helpers instead.
 */
import type { ISODate } from '@core/storage/types';
import { DAYS_PER_WEEK } from '@core/constants';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** The months as the `common:month_*` translation keys name them, January first. */
export const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] as const;

/** The weekdays as the `common:weekday_*` translation keys name them, Sunday first as `Date.getDay()` counts. */
export const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

/** One of {@link WEEKDAY_KEYS}. */
export type WeekdayKey = typeof WEEKDAY_KEYS[number];

/** Monday, as `Date.getDay()` numbers it: the first day of the planner week unless the user picks another. */
export const DEFAULT_WEEK_START_DAY = 1;

/**
 * Reads a stored first weekday.
 * @param value - What the settings hold
 * @returns 0 (Sunday) to 6 (Saturday), or {@link DEFAULT_WEEK_START_DAY} for anything else
 */
export const toWeekStartDay = (value: unknown): number => {
    const day = Number(value);
    return value !== null && value !== '' && Number.isInteger(day) && day >= 0 && day <= 6 ? day : DEFAULT_WEEK_START_DAY;
};

/** One of {@link MONTH_KEYS}. */
export type MonthKey = typeof MONTH_KEYS[number];

// Two digits, with a leading zero.
const twoDigits = (value: number): string => String(value).padStart(2, '0');

/**
 * The local calendar date of a moment.
 * @param date - Any moment
 * @returns The date as 'YYYY-MM-DD', in the device's time zone
 */
export const toLocalISODate = (date: Date): ISODate =>
    `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

/**
 * Local midnight of a calendar date. `new Date('YYYY-MM-DD')` would be UTC
 * midnight, which is the previous evening west of Greenwich.
 * @param isoDate - A date as 'YYYY-MM-DD'
 * @returns Midnight of that day in the device's time zone
 */
export const fromLocalISODate = (isoDate: ISODate): Date => {
    const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
    return new Date(year, month - 1, day);
};

/**
 * Formats a date the way the app shows it: day, month and year, two digits each but the year.
 * @param date - Any moment
 * @param separator - What goes between the parts, '.' by default
 * @returns For example '05.03.2026'
 */
export const formatDayMonthYear = (date: Date, separator = '.'): string =>
    [twoDigits(date.getDate()), twoDigits(date.getMonth() + 1), String(date.getFullYear())].join(separator);

/**
 * Number of days in a month.
 * @param year - Full year
 * @param monthIndex - Month, 0 = January
 * @returns 28 to 31
 */
export const daysInMonth = (year: number, monthIndex: number): number => new Date(year, monthIndex + 1, 0).getDate();

/**
 * A date some whole days later (or earlier, for a negative count).
 * @param date - The starting date
 * @param days - Days to add
 * @returns A new date
 */
export const addDays = (date: Date, days: number): Date => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

/**
 * Whole calendar days from one date to another, ignoring the time of day.
 * @param from - The earlier date
 * @param to - The later date
 * @returns Days between them; negative when `to` is earlier
 */
export const daysBetween = (from: Date, to: Date): number => {
    const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((end.getTime() - start.getTime()) / MILLISECONDS_PER_DAY);
};

// A birthday as the app stores it, and as older versions stored what was typed.
const ISO_DATE_PATTERN = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
const DAY_MONTH_YEAR_PATTERN = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

/**
 * Reads a stored birthday. New profiles store 'YYYY-MM-DD'; older versions
 * stored whatever was typed, usually 'DD.MM.YYYY'. Both are read, as local
 * midnight; anything else, or a day that does not exist, gives null.
 * @param stored - The stored birthday
 * @returns The birthday, or null when there is none or it cannot be read
 */
export const parseBirthday = (stored: string | null | undefined): Date | null => {
    if (!stored) return null;
    const text = stored.trim();

    let year: number;
    let month: number;
    let day: number;
    const iso = ISO_DATE_PATTERN.exec(text);
    const dayMonthYear = DAY_MONTH_YEAR_PATTERN.exec(text);
    if (iso) {
        year = Number(iso[1]);
        month = Number(iso[2]);
        day = Number(iso[3]);
    } else if (dayMonthYear) {
        day = Number(dayMonthYear[1]);
        month = Number(dayMonthYear[2]);
        year = Number(dayMonthYear[3]);
    } else {
        return null;
    }

    // new Date() rolls 31.02. over into March; such a date was mistyped, not meant.
    const date = new Date(year, month - 1, day);
    const isRealDay = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    return isRealDay ? date : null;
};

/**
 * The first day of the week a date belongs to.
 * @param date - Any date
 * @param weekStartDay - The weekday weeks start on, 0 = Sunday … 6 = Saturday
 * @returns Local midnight of that week's first day
 */
export const startOfWeek = (date: Date, weekStartDay: number): Date => {
    const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const daysSinceStart = (midnight.getDay() - weekStartDay + DAYS_PER_WEEK) % DAYS_PER_WEEK;
    return addDays(midnight, -daysSinceStart);
};
