/**
 * The arithmetic behind tuning a planned dish in the planner (ADR 0019), free
 * of React: which ingredient rows one portion has, and how changing a row's
 * grams changes the stored tuning. Only grams that differ from the dish are
 * kept, so a row set back to the dish's amount follows the dish again.
 */
import { tunedPortionLines } from '@core/calculations';
import type { MealTuning } from '@core/calculations';
import type { Dish, Ingredient } from '@core/storage/types';

// Grams closer than this to the dish's own amount count as the dish's amount,
// so a value only rounded for display is not stored as a change.
const SAME_GRAMS_TOLERANCE = 0.5;

// Below this many grams the list shows one decimal.
const SMALL_AMOUNT_GRAMS = 10;

/** One ingredient of one portion, as the tuning list shows it. */
export interface TuningRow {
    ingredientId: number;
    name: string;
    /** Grams in one portion of the dish itself, or null for an ingredient only this meal has. */
    dishGrams: number | null;
    /** Grams in one portion of this meal; 0 when left out. */
    grams: number;
    /** Whether the meal's grams differ from the dish's. */
    isTuned: boolean;
}

/**
 * The rows of one portion: every line of the dish, left-out ones at 0 g, then
 * the ingredients only this meal has.
 * @param dish - The planned dish
 * @param tuning - The meal's tuning so far
 * @param ingredients - All ingredients, for their names
 * @returns The rows, in the dish's order
 */
export const tuningRows = (dish: Dish, tuning: MealTuning, ingredients: readonly Ingredient[]): TuningRow[] => {
    const names = new Map(ingredients.map(ingredient => [ingredient.id, ingredient.name]));
    const nameOf = (id: number): string => names.get(id) ?? '?';
    const dishPortion = tunedPortionLines(dish, undefined);
    const rows: TuningRow[] = [];

    for (const line of dishPortion) {
        const own = tuning[String(line.ingredientId)];
        rows.push({
            ingredientId: line.ingredientId,
            name: nameOf(line.ingredientId),
            dishGrams: line.grams,
            grams: own ?? line.grams,
            isTuned: own !== undefined,
        });
    }
    // Ingredients the dish does not have, added to this meal only.
    const inDish = new Set(dishPortion.map(line => line.ingredientId));
    for (const [id, grams] of Object.entries(tuning)) {
        const ingredientId = Number(id);
        if (inDish.has(ingredientId)) continue;
        rows.push({ ingredientId, name: nameOf(ingredientId), dishGrams: null, grams, isTuned: true });
    }
    return rows;
};

/**
 * The tuning after one row's grams changed. Grams equal to the dish's own
 * amount remove the row from the tuning, so it follows the dish again.
 * @param tuning - The tuning so far
 * @param row - The row that changed
 * @param grams - Its new grams in one portion (0 leaves it out)
 * @returns The new tuning
 */
export const withRowGrams = (tuning: MealTuning, row: TuningRow, grams: number): MealTuning => {
    const next = { ...tuning };
    const key = String(row.ingredientId);
    const sameAsDish = row.dishGrams !== null && Math.abs(grams - row.dishGrams) < SAME_GRAMS_TOLERANCE;
    if (sameAsDish) delete next[key];
    else next[key] = Math.max(0, grams);
    return next;
};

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
