/** What the bodies of the iOS Shortcuts for steps, sleep and heart have in common (ADR 0074, ADR 0075, ADR 0084). */
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { Moment } from './sleepNights';

/** Why a body was refused, with the value that was sent, so the Shortcut shows what went wrong. */
export interface ShortcutBodyError {
    error: string;
    received?: unknown;
}

/**
 * Reads one or several values: Shortcuts gives them as a list, or as text with one on each line.
 * @param value - The field of the body
 * @returns The values, without empty ones
 */
export const readList = (value: unknown): unknown[] => {
    const items: unknown[] = Array.isArray(value) ? value : [value];
    return items
        .flatMap(item => (typeof item === 'string' ? item.split('\n').map(line => line.trim()) : [item]))
        .filter(item => item !== undefined && item !== null && item !== '');
};

const DATE_LENGTH = 10;
// A local time with its offset. One in UTC ("Z") does not say what the user's clock showed.
const LOCAL_TIME = /^20\d{2}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d(:\d{2}(\.\d+)?)?[+-]\d{2}:?\d{2}$/;

/**
 * Reads a local time with its offset.
 * @param value - The value sent
 * @returns The moment with its text, or null when it is none
 */
export const readMoment = (value: unknown): Moment | null => {
    if (typeof value !== 'string' || !LOCAL_TIME.test(value)) return null;
    const date = value.slice(0, DATE_LENGTH);
    // Date.parse would turn the 30th of February into a day of March.
    if (toLocalISODate(fromLocalISODate(date)) !== date) return null;
    const ms = Date.parse(value.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
    return Number.isNaN(ms) ? null : { text: value, ms };
};
