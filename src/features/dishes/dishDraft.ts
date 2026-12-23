/**
 * A dish being created or edited, free of React: its ingredient lines with the
 * nutrition needed to show live totals, and the conversion to what storage saves.
 */
import type { Nutrition } from '@core/calculations';
import type { DishIngredient, DishInput, Ingredient } from '@core/storage/types';

/** Grams a newly added ingredient starts with. */
export const DEFAULT_INGREDIENT_GRAMS = 100;

const GRAMS_PER_100G = 100;
const GRAMS_PER_KG = 1000;

/** One ingredient line of the draft, carrying the nutrition per 100 g for the live totals. */
export interface DraftIngredient {
    ingredientId: number;
    /** Empty if the ingredient was deleted meanwhile. */
    ingredientName: string;
    grams: number;
    caloriesPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
    pricePerKg: number;
}

/**
 * A new draft line for an ingredient.
 * @param ingredient - The ingredient from storage
 * @param grams - Amount in grams
 * @returns The draft line
 */
export const toDraftIngredient = (ingredient: Ingredient, grams: number = DEFAULT_INGREDIENT_GRAMS): DraftIngredient => ({
    ingredientId: ingredient.id,
    ingredientName: ingredient.name,
    grams,
    caloriesPer100g: ingredient.caloriesPer100g,
    proteinPer100g: ingredient.proteinPer100g,
    carbsPer100g: ingredient.carbsPer100g,
    fatPer100g: ingredient.fatPer100g,
    pricePerKg: ingredient.pricePerKg,
});

/**
 * Turns the stored lines of a dish into draft lines, looking up each
 * ingredient's nutrition. A line whose ingredient was deleted keeps its grams
 * and counts as zero.
 * @param dishIngredients - The dish's stored lines
 * @param ingredients - All ingredients
 * @returns The draft lines, in the same order
 */
export const toDraftIngredients = (
    dishIngredients: readonly DishIngredient[],
    ingredients: readonly Ingredient[],
): DraftIngredient[] =>
    dishIngredients.map(line => {
        const ingredient = ingredients.find(candidate => candidate.id === line.ingredientId);
        if (ingredient) {
            return toDraftIngredient(ingredient, line.grams);
        }
        return {
            ingredientId: line.ingredientId,
            ingredientName: line.ingredientName ?? '',
            grams: line.grams,
            caloriesPer100g: 0,
            proteinPer100g: 0,
            carbsPer100g: 0,
            fatPer100g: 0,
            pricePerKg: 0,
        };
    });

/**
 * Calories, macros and price of one draft line.
 * @param line - The draft line
 * @returns Its nutrition and price for the line's grams
 */
export const lineNutrition = (line: DraftIngredient): Nutrition => {
    const portionOf100g = line.grams / GRAMS_PER_100G;
    return {
        calories: line.caloriesPer100g * portionOf100g,
        protein: line.proteinPer100g * portionOf100g,
        carbs: line.carbsPer100g * portionOf100g,
        fat: line.fatPer100g * portionOf100g,
        price: (line.pricePerKg / GRAMS_PER_KG) * line.grams,
    };
};

/**
 * Totals of the whole draft recipe.
 * @param lines - The draft lines
 * @returns Summed nutrition and price, unrounded
 */
export const draftTotals = (lines: readonly DraftIngredient[]): Nutrition => {
    const totals: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };
    for (const line of lines) {
        const nutrition = lineNutrition(line);
        totals.calories += nutrition.calories;
        totals.protein += nutrition.protein;
        totals.carbs += nutrition.carbs;
        totals.fat += nutrition.fat;
        totals.price += nutrition.price;
    }
    return totals;
};

/**
 * Parses a grams field: a decimal number with a comma or a point, or 0 when it is not one.
 * @param text - What the user typed
 * @returns The grams
 */
export const parseGrams = (text: string): number => parseFloat(text.replace(',', '.')) || 0;

/** Why a draft cannot be saved yet. */
export type DraftProblem = 'missingName' | 'noIngredients';

/**
 * Checks that the draft can be saved and builds what storage expects.
 * @param name - The dish name as typed
 * @param servingsText - The servings field as typed; anything but a whole number above 0 becomes 1
 * @param lines - The draft lines
 * @returns The dish to save, or the first problem found
 */
export const toDishInput = (
    name: string,
    servingsText: string,
    lines: readonly DraftIngredient[],
): { dish: DishInput } | { problem: DraftProblem } => {
    const trimmedName = name.trim();
    if (!trimmedName) {
        return { problem: 'missingName' };
    }
    if (lines.length === 0) {
        return { problem: 'noIngredients' };
    }
    const parsedServings = parseInt(servingsText, 10);
    return {
        dish: {
            name: trimmedName,
            servings: parsedServings > 0 ? parsedServings : 1,
            ingredients: lines.map(line => ({ ingredientId: line.ingredientId, grams: line.grams })),
        },
    };
};
