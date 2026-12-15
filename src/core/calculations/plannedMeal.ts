// A planned meal beyond "this dish, this many portions" (ADR 0019).
//
// A planned dish may be TUNED: some ingredients get their own grams for one
// portion (less pasta in today's Bolognese), the rest stay as the dish has
// them. A ONE-OFF meal has no dish at all, only a name and its nutrition.
//
// These functions work out what such a meal contains and is worth, the same
// way on the web, on native and on the server.

import { GRAMS_PER_KG, GRAMS_PER_100G } from '@core/constants';
import { mealEntryNutrition, normalizeServings } from './mealNutrition';
import type { DishTotals, Nutrition } from './mealNutrition';

/**
 * Grams in ONE portion that differ from the dish, by ingredient id (a JSON
 * object, so the ids are strings). 0 leaves the ingredient out; an id the dish
 * does not use adds that ingredient.
 */
export type MealTuning = Record<string, number>;

/** A meal without a dish: its name and the nutrition of one portion. */
export interface OneOffMeal {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

/** One line of a recipe: an ingredient and its grams. */
export interface IngredientLine {
    ingredientId: number;
    grams: number;
}

/** What working out a line's nutrition needs to know about an ingredient. */
export interface IngredientValues {
    id: number;
    caloriesPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
    pricePerKg: number;
}

/** A dish as these functions need it: its whole-recipe totals and lines. */
export interface PlannedDish extends DishTotals {
    servings: number;
    ingredients: IngredientLine[];
}

/** The parts of a planned meal that decide what it contains. */
export interface PlannedMealContent {
    servingsEaten?: number | null;
    tuning?: MealTuning | null;
    oneOff?: OneOffMeal | null;
}

/**
 * Whether a tuning changes anything at all.
 * @param tuning - The stored tuning, if any
 * @returns True when at least one ingredient has its own amount
 */
export const isTuned = (tuning: MealTuning | null | undefined): tuning is MealTuning =>
    !!tuning && Object.keys(tuning).length > 0;

/**
 * The ingredient lines of ONE portion of a dish, with the tuning applied: the
 * dish's own lines divided by its portions, tuned ingredients at their own
 * grams, left-out ones dropped, added ones appended.
 * @param dish - The dish
 * @param tuning - Grams per portion that differ from the dish
 * @returns The lines of one portion
 */
export const tunedPortionLines = (dish: PlannedDish, tuning: MealTuning | null | undefined): IngredientLine[] => {
    const portions = normalizeServings(dish.servings);
    const lines: IngredientLine[] = [];
    const seen = new Set<number>();

    for (const line of dish.ingredients) {
        seen.add(line.ingredientId);
        const own = tuning?.[String(line.ingredientId)];
        const grams = own ?? line.grams / portions;
        if (grams > 0) lines.push({ ingredientId: line.ingredientId, grams });
    }
    // Ingredients the dish does not have, added to this meal only.
    for (const [id, grams] of Object.entries(tuning ?? {})) {
        const ingredientId = Number(id);
        if (!seen.has(ingredientId) && grams > 0) lines.push({ ingredientId, grams });
    }
    return lines;
};

/**
 * The nutrition and cost of some ingredient lines. Lines whose ingredient is
 * unknown (deleted since) count as nothing.
 * @param lines - Ingredients and their grams
 * @param ingredients - The ingredients the lines may use
 * @returns Their nutrition
 */
export const linesNutrition = (lines: readonly IngredientLine[], ingredients: readonly IngredientValues[]): Nutrition => {
    const byId = new Map(ingredients.map(ingredient => [ingredient.id, ingredient]));
    const total: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };
    for (const line of lines) {
        const ingredient = byId.get(line.ingredientId);
        if (!ingredient) continue;
        const hundreds = line.grams / GRAMS_PER_100G;
        total.calories += ingredient.caloriesPer100g * hundreds;
        total.protein += ingredient.proteinPer100g * hundreds;
        total.carbs += ingredient.carbsPer100g * hundreds;
        total.fat += ingredient.fatPer100g * hundreds;
        total.price += (ingredient.pricePerKg / GRAMS_PER_KG) * line.grams;
    }
    return total;
};

/**
 * What a planned meal is worth for the portions it stands for: a one-off by
 * its own values, a plain dish by its stored totals, a tuned dish by its
 * tuned lines.
 * @param meal - The planned meal's portions, tuning and one-off values
 * @param dish - Its dish, or undefined for a one-off or a deleted dish
 * @param ingredients - All ingredients (needed for a tuned dish only)
 * @returns Its nutrition
 */
export const plannedMealNutrition = (
    meal: PlannedMealContent,
    dish: PlannedDish | null | undefined,
    ingredients: readonly IngredientValues[],
): Nutrition => {
    const portions = normalizeServings(meal.servingsEaten);
    if (meal.oneOff) {
        return {
            calories: meal.oneOff.calories * portions,
            protein: meal.oneOff.protein * portions,
            carbs: meal.oneOff.carbs * portions,
            fat: meal.oneOff.fat * portions,
            price: 0,
        };
    }
    if (!dish || !isTuned(meal.tuning)) return mealEntryNutrition(dish, portions);

    const onePortion = linesNutrition(tunedPortionLines(dish, meal.tuning), ingredients);
    return {
        calories: onePortion.calories * portions,
        protein: onePortion.protein * portions,
        carbs: onePortion.carbs * portions,
        fat: onePortion.fat * portions,
        price: onePortion.price * portions,
    };
};

/**
 * What a planned meal puts on the shopping list. Like before tuning, a planned
 * dish stands for cooking its whole recipe; a tuned one with its tuned amounts
 * scaled up to the recipe's portions. A one-off meal needs no shopping.
 * @param meal - The planned meal's tuning and one-off values
 * @param dish - Its dish, or undefined for a one-off or a deleted dish
 * @returns The lines to buy for it
 */
export const plannedMealShoppingLines = (meal: PlannedMealContent, dish: PlannedDish | null | undefined): IngredientLine[] => {
    if (meal.oneOff || !dish) return [];
    if (!isTuned(meal.tuning)) return dish.ingredients.map(line => ({ ingredientId: line.ingredientId, grams: line.grams }));
    const portions = normalizeServings(dish.servings);
    return tunedPortionLines(dish, meal.tuning).map(line => ({ ingredientId: line.ingredientId, grams: line.grams * portions }));
};
