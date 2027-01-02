/**
 * The goal phase's date range: its defaults and how far through it today is.
 */
import type { ISODate } from '@core/storage/types';
import { addDays, daysBetween, toLocalISODate } from '@core/utils/dates';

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
 * A calendar date as a phase date is stored: a moment of that day. Noon UTC falls on the same calendar day in every time
 * zone from UTC-11 to UTC+11, so the app and the server read the same day wherever the user is.
 * @param date - The day, YYYY-MM-DD
 * @returns The stored form
 */
export const phaseDateToStore = (date: ISODate): string => `${date}T12:00:00.000Z`;

/**
 * A stored phase date as a calendar day.
 * @param stored - What the settings hold
 * @returns The day, or null when there is none
 */
export const storedPhaseDay = (stored: unknown): ISODate | null => {
    if (typeof stored !== 'string') return null;
    const moment = new Date(stored);
    return Number.isNaN(moment.getTime()) ? null : toLocalISODate(moment);
};

/** Where today lies in a phase, counted in calendar days. */
export interface PhaseDay {
    /** Today's day of the phase, 1 on the start day; 0 before the start. */
    day: number;
    /** How many days the phase has, start and end day included; at least 1. */
    total: number;
    /** Whether the end day is reached: the goal of the phase. */
    done: boolean;
    /** How far along the phase is, 0 on the first day and 1 on the last. */
    progress: number;
}

/**
 * Today's day of the phase, for "Day 18 of 84" in the settings.
 * After the end day it stays on the last day.
 * @param range - The phase's start and end
 * @param today - The day to place
 * @returns The day, the number of days, whether the end is reached, and the progress
 */
export const phaseDay = (range: PhaseRange, today: Date): PhaseDay => {
    const total = Math.max(1, daysBetween(range.start, range.end) + 1);
    const sinceStart = daysBetween(range.start, today);
    const day = Math.min(total, Math.max(0, sinceStart + 1));
    const progress = total === 1 ? 1 : Math.max(0, day - 1) / (total - 1);
    return { day, total, done: day >= total, progress };
};

/** What is left of a phase. */
export type PhaseRemainder =
    | { kind: 'notStarted' }
    /** At least one day after today. */
    | { kind: 'running'; daysLeft: number }
    | { kind: 'lastDay' }
    /** Its end has passed, and the phase goes on until the user starts another. */
    | { kind: 'over'; daysOver: number };

/**
 * How much of a phase is left today, for "18 days left".
 * @param range - The phase's start and end
 * @param today - The day to count from
 * @returns The days left, or that it has not begun, ends today or is over
 */
export const phaseRemainder = (range: PhaseRange, today: Date): PhaseRemainder => {
    const daysLeft = daysBetween(today, range.end);
    if (daysLeft < 0) return { kind: 'over', daysOver: -daysLeft };
    if (daysBetween(today, range.start) > 0) return { kind: 'notStarted' };
    return daysLeft === 0 ? { kind: 'lastDay' } : { kind: 'running', daysLeft };
};
