// Amounts as people type and read them: with a comma or a point, and small ones with a decimal.
// Below this many grams the list shows one decimal.
const SMALL_AMOUNT_GRAMS = 10;

/**
 * Grams as the list shows them: whole grams, or one decimal below 10 g.
 * @param grams - The grams
 * @param locale - The language to format in, e.g. 'de'
 * @returns The formatted number, without unit
 */
export const formatGrams = (grams: number, locale: string): string => {
    const digits = grams > 0 && grams < SMALL_AMOUNT_GRAMS ? 1 : 0;
    return grams.toLocaleString(locale, { maximumFractionDigits: digits });
};

/**
 * Reads an amount typed by the user (grams, kcal), with a comma or a point as decimal mark.
 * @param text - What was typed
 * @returns The amount, or null when it is not a number of zero or more
 */
export const parseAmount = (text: string): number | null => {
    const value = Number(text.trim().replace(',', '.'));
    if (text.trim() === '' || !Number.isFinite(value) || value < 0) return null;
    return value;
};
