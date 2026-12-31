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
import type { SugarFibre, SugarFibreAmounts } from './sugarFibre';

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
    /** Sugar and fibre in one portion (#567); one that is missing is unknown, not 0. */
    sugarFibre?: SugarFibre;
}

/** What an eaten meal of a dish was when it was ticked off (ADR 0055): the dish's name, and one portion's worth. */
export interface EatenMeal extends Nutrition {
    name: string;
    /** Its sugar and fibre then (#567); absent when nothing was known, as for meals eaten before the app kept them. */
    sugarFibre?: SugarFibreAmounts;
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
    sugarFibre?: SugarFibre;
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
    /** What it was when it was eaten; it then counts instead of the dish. */
    eaten?: EatenMeal | null;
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
 * its own values, an eaten meal by its record, a plain dish by its stored
 * totals, a tuned dish by its tuned lines.
 * @param meal - The planned meal's portions, tuning, one-off values and record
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
    if (meal.eaten) {
        return {
            calories: meal.eaten.calories * portions,
            protein: meal.eaten.protein * portions,
            carbs: meal.eaten.carbs * portions,
            fat: meal.eaten.fat * portions,
            price: meal.eaten.price * portions,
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
 * What a planned meal puts on the shopping list: the ingredients of the
 * portions it stands for (ADR 0022). Two portions of a recipe that yields
 * four buy half the recipe; a tuned meal buys its tuned amounts per portion.
 * A one-off meal needs no shopping.
 * @param meal - The planned meal's portions, tuning and one-off values
 * @param dish - Its dish, or undefined for a one-off or a deleted dish
 * @returns The lines to buy for it
 */
export const plannedMealShoppingLines = (meal: PlannedMealContent, dish: PlannedDish | null | undefined): IngredientLine[] => {
    if (meal.oneOff || !dish) return [];
    const portionsPlanned = normalizeServings(meal.servingsEaten);
    return tunedPortionLines(dish, meal.tuning).map(line => ({ ingredientId: line.ingredientId, grams: line.grams * portionsPlanned }));
};

/** A planned dish as the shopping list and the stock need it. */
export interface PlannedDishPortions {
    dishId: number;
    /** Portions planned; absent means one. */
    servingsEaten?: number;
    tuning?: MealTuning;
}

/**
 * A planned dish for the shopping list and the stock, leaving out what is
 * the default (one portion, no tuning) so stored and compared values stay short.
 * @param dishId - The planned dish
 * @param servingsEaten - Portions planned, as stored (may be missing)
 * @param tuning - The meal's tuning, as stored (may be missing)
 * @returns The planned dish
 */
export const toPlannedDishPortions = (dishId: number, servingsEaten: unknown, tuning: MealTuning | null | undefined): PlannedDishPortions => {
    const planned: PlannedDishPortions = { dishId };
    const portions = normalizeServings(servingsEaten);
    if (portions !== 1) planned.servingsEaten = portions;
    if (isTuned(tuning)) planned.tuning = tuning;
    return planned;
};

/**
 * A planned meal as a week preset keeps it (ADR 0019): a bare dish id for one
 * plain portion, as presets always held, or the meal's details.
 */
export type PresetMeal = number | PresetMealDetails;

/** A preset meal with more than a dish id: portions, tuning, or a one-off meal. */
export interface PresetMealDetails {
    /** Absent for a one-off meal. */
    dishId?: number;
    servingsEaten?: number;
    tuning?: MealTuning;
    oneOff?: OneOffMeal;
}

/** A preset meal read back: what to plan again. */
export interface PlannedMealSpec {
    dishId: number | null;
    servingsEaten: number;
    tuning?: MealTuning;
    oneOff?: OneOffMeal;
}

/**
 * How a preset keeps a planned meal: a bare dish id when it is one plain
 * portion, its details otherwise.
 * @param meal - The planned meal's dish, portions, tuning or one-off values
 * @returns What the preset stores, or null for a meal with neither dish nor one-off values
 */
export const toPresetMeal = (meal: PlannedMealContent & { dishId?: number | null }): PresetMeal | null => {
    const servingsEaten = normalizeServings(meal.servingsEaten);
    if (meal.oneOff) return servingsEaten === 1 ? { oneOff: meal.oneOff } : { oneOff: meal.oneOff, servingsEaten };
    if (typeof meal.dishId !== 'number') return null;
    const tuned = isTuned(meal.tuning);
    if (!tuned && servingsEaten === 1) return meal.dishId;
    const details: PresetMealDetails = { dishId: meal.dishId };
    if (servingsEaten !== 1) details.servingsEaten = servingsEaten;
    if (tuned) details.tuning = meal.tuning as MealTuning;
    return details;
};

/**
 * What a preset meal plans again. Anything unreadable gives null and is skipped.
 * @param item - A stored preset meal
 * @returns The meal to plan, or null
 */
export const fromPresetMeal = (item: unknown): PlannedMealSpec | null => {
    if (typeof item === 'number') return Number.isFinite(item) && item > 0 ? { dishId: item, servingsEaten: 1 } : null;
    if (typeof item !== 'object' || item === null) return null;
    const details = item as PresetMealDetails;
    const servingsEaten = normalizeServings(details.servingsEaten);
    if (details.oneOff && typeof details.oneOff.name === 'string') {
        return { dishId: null, servingsEaten, oneOff: details.oneOff };
    }
    if (typeof details.dishId !== 'number') return null;
    return isTuned(details.tuning)
        ? { dishId: details.dishId, servingsEaten, tuning: details.tuning }
        : { dishId: details.dishId, servingsEaten };
};
