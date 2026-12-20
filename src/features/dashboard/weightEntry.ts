/**
 * Reading the weight-entry form's weight field, and stepping it with − and +.
 */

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
