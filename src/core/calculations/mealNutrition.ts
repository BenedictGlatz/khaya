// Nutrition for a planned meal entry.
//
// A dish stores the totals for the WHOLE recipe (`totalCalories` is every
// ingredient added up) plus how many portions that recipe yields (`servings`).
// A planned entry records how many of those portions are actually eaten
// (`servingsEaten`), which defaults to one and may be fractional.
//
// So: whole recipe -> one portion -> the portions eaten.

import { DEFAULT_SERVINGS_EATEN } from '@core/constants';

const EMPTY_NUTRITION = Object.freeze({ calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 });

/**
 * Coerce a stored portion count into a usable positive number.
 * @param {*} value - Raw value from the database or user input
 * @param {number} [fallback] - Value to use when the input is unusable
 * @returns {number} A finite number greater than zero
 */
export const normalizeServings = (value, fallback = 1) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return parsed;
};

/**
 * Scale a dish's whole-recipe totals down to the portions actually eaten.
 * @param {object} dish - Dish totals, using either camelCase or snake_case keys
 * @param {number} [servingsEaten] - Portions eaten from that dish
 * @returns {{calories: number, protein: number, carbs: number, fat: number, price: number}} Scaled nutrition
 */
export const mealEntryNutrition = (dish, servingsEaten = DEFAULT_SERVINGS_EATEN) => {
    if (!dish) return { ...EMPTY_NUTRITION };

    // A recipe always yields at least one portion, so a missing or zero
    // `servings` must not turn the division into Infinity.
    const portionsPerRecipe = normalizeServings(dish.servings ?? dish.total_servings, 1);
    const portionsEaten = normalizeServings(servingsEaten, DEFAULT_SERVINGS_EATEN);
    const factor = portionsEaten / portionsPerRecipe;

    const read = (camel, snake) => Number(dish[camel] ?? dish[snake] ?? 0) || 0;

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
 * @param {Array<object>} entries - Entries carrying calories/protein/carbs/fat/price
 * @returns {{calories: number, protein: number, carbs: number, fat: number, price: number}} Summed nutrition
 */
export const sumNutrition = (entries) => {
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
