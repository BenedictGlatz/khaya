/**
 * Reading the weight-entry form's weight field, and stepping it with − and +,
 * and its body fat field (#319).
 */
import { parseBodyFat } from '@core/calculations';
import type { BodyFatReading, BodyFatSource } from '@core/storage/types';

// Anything above this is a typo, not a body weight.
const MAX_BODY_WEIGHT_KG = 500;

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
 * The weight one step of the dialog's − or + away, rounded to 0.1 kg.
 * @param text - The weight field as it is
 * @param stepKg - The change, negative for −
 * @param fallback - The weight to step from when the field holds none, e.g. the last weigh-in
 * @returns The new field text with one decimal, or the field unchanged when there is nothing to step
 */
export const stepWeight = (text: string, stepKg: number, fallback: number | null): string => {
    const current = parseWeight(text) ?? fallback;
    if (current === null) return text;
    const next = Math.round((current + stepKg) * 10) / 10;
    if (next <= 0 || next > MAX_BODY_WEIGHT_KG) return text;
    return next.toFixed(1);
};

/** The body fat field cannot be read: neither empty nor a plausible percentage. */
export const INVALID_BODY_FAT = 'invalid';

/**
 * What the body fat field of a weigh-in saves (#319). An empty field removes
 * the day's body fat; the value it had keeps where it came from, and a changed
 * one counts as typed in, or as measured when the calculator filled it in.
 * @param text - What the field holds
 * @param original - The body fat the weigh-in had, if any
 * @param newSource - Where a changed value came from; typed in unless the calculator gave it
 * @returns The body fat to save, null to remove it, or {@link INVALID_BODY_FAT}
 */
export const bodyFatToSave = (
    text: string,
    original: BodyFatReading | undefined,
    newSource: BodyFatSource = 'manual',
): BodyFatReading | null | typeof INVALID_BODY_FAT => {
    if (text.trim() === '') return null;
    const percent = parseBodyFat(text);
    if (percent === null) return INVALID_BODY_FAT;
    if (original && original.percent === percent) return original;
    return { percent, source: newSource };
};
