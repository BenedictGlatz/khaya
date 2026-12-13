/**
 * Reading the weight-entry form: the weight field and the optional date in the
 * DD.MM.YYYY form people type it in.
 */
import type { ISODate } from '@core/storage/types';
import { daysInMonth, toLocalISODate } from '@core/utils/dates';

// Anything above this is a typo, not a body weight.
const MAX_BODY_WEIGHT_KG = 500;

const DISPLAY_DATE_PATTERN = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

/**
 * Reads the weight field. A comma counts as the decimal mark, as German keyboards type it.
 * @param text - What the user typed
 * @returns The weight in kg, or null when it is not a plausible body weight
 */
export const parseWeight = (text: string): number | null => {
    const value = Number(text.trim().replace(',', '.'));
    if (text.trim() === '' || !Number.isFinite(value) || value <= 0 || value > MAX_BODY_WEIGHT_KG) return null;
    return value;
};

/**
 * Reads a date typed as DD.MM.YYYY.
 * @param text - What the user typed
 * @param today - The current date; later days are refused
 * @returns The date as 'YYYY-MM-DD', or null when it is malformed, impossible or in the future
 */
export const parseDisplayDate = (text: string, today: Date): ISODate | null => {
    const match = DISPLAY_DATE_PATTERN.exec(text.trim());
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);
    if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month - 1)) return null;

    const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    // ISO dates compare correctly as strings.
    return isoDate > toLocalISODate(today) ? null : isoDate;
};
