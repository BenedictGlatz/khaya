// What an eaten meal was worth on the day it was eaten (ADR 0055).
//
// A planned meal refers to its dish, so its nutrition follows the recipe. Once
// it is ticked off it must not: the past would change with every recipe. So
// ticking off records the dish's name and the nutrition of one portion with the
// meal, and an eaten meal is read from that record.

import { plannedMealNutrition } from './plannedMeal';
import type { EatenMeal, IngredientValues, MealTuning, PlannedDish } from './plannedMeal';
import { mealSugarFibre } from './sugarFibre';
import type { SugarFibreAmounts } from './sugarFibre';

// Two decimals are plenty, and keep what is stored for years short.
const round = (value: number): number => Math.round(value * 100) / 100;

const NUMBER_FIELDS = ['calories', 'protein', 'carbs', 'fat', 'price'] as const;

// The amounts as the record keeps them.
const roundedAmounts = ({ sugar, fibre }: SugarFibreAmounts): SugarFibreAmounts => ({
    ...(sugar ? { sugar: { ...sugar, amount: round(sugar.amount) } } : {}),
    ...(fibre ? { fibre: { ...fibre, amount: round(fibre.amount) } } : {}),
});

/**
 * The record of a dish as it is now: its name and what one portion is worth.
 * @param dish - The dish, with its name
 * @param tuning - Grams per portion that differ from the dish in this meal
 * @param ingredients - All ingredients, for a tuned meal and for the sugar and fibre
 * @returns The record to keep with the eaten meal
 */
export const eatenMealOf = (
    dish: PlannedDish & { name: string },
    tuning: MealTuning | null | undefined,
    ingredients: readonly IngredientValues[],
): EatenMeal => {
    const portion = plannedMealNutrition({ servingsEaten: 1, tuning }, dish, ingredients);
    const sugarFibre = roundedAmounts(mealSugarFibre({ servingsEaten: 1, tuning }, dish, ingredients));
    return {
        name: dish.name,
        calories: round(portion.calories),
        protein: round(portion.protein),
        carbs: round(portion.carbs),
        fat: round(portion.fat),
        price: round(portion.price),
        ...(Object.keys(sugarFibre).length > 0 ? { sugarFibre } : {}),
    };
};

/**
 * The record a meal of a dish has after it was ticked off, unticked or tuned:
 * the dish as it is now when it counts as eaten, none when it is only planned.
 * With the dish deleted nothing can be worked out, so the record stays as it is.
 * @param consumed - Whether the meal counts as eaten now
 * @param previous - The record it had, if any
 * @param dish - Its dish, or undefined when it was deleted
 * @param tuning - The meal's tuning
 * @param ingredients - All ingredients
 * @returns The record to store, or undefined for none
 */
export const eatenRecordAfter = (
    consumed: boolean,
    previous: EatenMeal | undefined,
    dish: (PlannedDish & { name: string }) | undefined,
    tuning: MealTuning | null | undefined,
    ingredients: readonly IngredientValues[],
): EatenMeal | undefined => {
    if (!dish) return previous;
    return consumed ? eatenMealOf(dish, tuning, ingredients) : undefined;
};

/**
 * A stored record read back. Anything unreadable counts as none.
 * @param value - The stored value
 * @returns The record, or undefined
 */
export const readEatenMeal = (value: unknown): EatenMeal | undefined => {
    if (typeof value !== 'object' || value === null) return undefined;
    const record = value as Record<string, unknown>;
    if (typeof record.name !== 'string') return undefined;
    if (!NUMBER_FIELDS.every(field => Number.isFinite(record[field]))) return undefined;
    return value as EatenMeal;
};

/**
 * The record a meal is to be shown by: an eaten meal by what it was, a planned
 * one by its dish, unless that dish is gone and the record is all there is.
 * @param value - The stored record, if any
 * @param consumed - Whether the meal counts as eaten
 * @param dishExists - Whether its dish still exists
 * @returns The record to use, or undefined to go by the dish
 */
export const recordToShow = (value: unknown, consumed: boolean, dishExists: boolean): EatenMeal | undefined =>
    (consumed || !dishExists ? readEatenMeal(value) : undefined);

/**
 * Whether two tunings say the same.
 * @param one - A tuning, or none
 * @param other - Another tuning, or none
 * @returns True when every ingredient has the same grams in both
 */
export const isSameTuning = (one: MealTuning | null | undefined, other: MealTuning | null | undefined): boolean => {
    const first = Object.entries(one ?? {});
    const second = other ?? {};
    return first.length === Object.keys(second).length && first.every(([id, grams]) => second[id] === grams);
};
