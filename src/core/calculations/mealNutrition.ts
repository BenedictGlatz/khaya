// Nutrition for a planned meal entry.
//
// A dish stores the totals for the WHOLE recipe (`totalCalories` is every
// ingredient added up) plus how many portions that recipe yields (`servings`).
// A planned entry records how many of those portions are actually eaten
// (`servingsEaten`), which defaults to one and may be fractional.
//
// So: whole recipe -> one portion -> the portions eaten.

import { DEFAULT_SERVINGS_EATEN } from '@core/constants';

/** Energy, macros and cost of some amount of food. */
export interface Nutrition {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    price: number;
}

/**
 * Whole-recipe totals of a dish. Rows straight from SQLite use snake_case,
 * mapped objects use camelCase, so both spellings are accepted.
 */
export interface DishTotals {
    servings?: number | string | null;
    total_servings?: number | string | null;
    totalCalories?: number | string | null;
    total_calories?: number | string | null;
    totalProtein?: number | string | null;
    total_protein?: number | string | null;
    totalCarbs?: number | string | null;
    total_carbs?: number | string | null;
    totalFat?: number | string | null;
    total_fat?: number | string | null;
    totalPrice?: number | string | null;
    total_price?: number | string | null;
}

type DishTotalKey = Exclude<keyof DishTotals, 'servings' | 'total_servings'>;

const EMPTY_NUTRITION: Readonly<Nutrition> = Object.freeze({ calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 });

/**
 * Coerce a stored portion count into a usable positive number.
 * @param value - Raw value from the database or user input
 * @param fallback - Value to use when the input is unusable
 * @returns A finite number greater than zero
 */
export const normalizeServings = (value: unknown, fallback = 1): number => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return parsed;
};

/**
 * Scale a dish's whole-recipe totals down to the portions actually eaten.
 * @param dish - Dish totals, using either camelCase or snake_case keys
 * @param servingsEaten - Portions eaten from that dish
 * @returns Scaled nutrition
 */
export const mealEntryNutrition = (
    dish: DishTotals | null | undefined,
    servingsEaten: number | string | null = DEFAULT_SERVINGS_EATEN,
): Nutrition => {
    if (!dish) return { ...EMPTY_NUTRITION };

    // A recipe always yields at least one portion, so a missing or zero
    // `servings` must not turn the division into Infinity.
    const portionsPerRecipe = normalizeServings(dish.servings ?? dish.total_servings, 1);
    const portionsEaten = normalizeServings(servingsEaten, DEFAULT_SERVINGS_EATEN);
    const factor = portionsEaten / portionsPerRecipe;

    const read = (camel: DishTotalKey, snake: DishTotalKey): number =>
        Number(dish[camel] ?? dish[snake] ?? 0) || 0;

    return {
        calories: read('totalCalories', 'total_calories') * factor,
        protein: read('totalProtein', 'total_protein') * factor,
        carbs: read('totalCarbs', 'total_carbs') * factor,
        fat: read('totalFat', 'total_fat') * factor,
        price: read('totalPrice', 'total_price') * factor,
    };
};

/**
 * Add up the nutrition of many already-scaled meal entries.
 * @param entries - Entries carrying calories/protein/carbs/fat/price
 * @returns Summed nutrition
 */
export const sumNutrition = (
    entries: ReadonlyArray<Partial<Record<keyof Nutrition, unknown>> | null | undefined> | null | undefined,
): Nutrition => {
    const total = { ...EMPTY_NUTRITION };
    for (const entry of entries || []) {
        if (!entry) continue;
        total.calories += Number(entry.calories) || 0;
        total.protein += Number(entry.protein) || 0;
        total.carbs += Number(entry.carbs) || 0;
        total.fat += Number(entry.fat) || 0;
        total.price += Number(entry.price) || 0;
    }
    return total;
};
