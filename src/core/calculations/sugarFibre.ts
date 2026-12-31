// Sugar and fibre of dishes, planned meals and days (#567, ADR 0079).
//
// As with vitamins and minerals, what an ingredient does not say is UNKNOWN,
// never 0. So every sum carries along whether something was missing from it, and
// a sum of nothing but unknowns is missing itself.

import { GRAMS_PER_100G } from '@core/constants';
import { ADULT_AGE } from '@core/constants/micronutrients';
import { FIBRE_MINIMUM_GRAMS, SUGAR_FIBRE_KEYS, SUGAR_LIMIT_CALORIES, SUGAR_LIMIT_GRAMS } from '@core/constants/sugarFibre';
import type { SugarFibreKey } from '@core/constants/sugarFibre';
import { normalizeServings } from './mealNutrition';
import { readNutrientValues } from './micronutrients';
import type { MicronutrientValue } from './micronutrients';
import { tunedPortionLines } from './plannedMeal';
import type { IngredientLine, PlannedDish, PlannedMealContent } from './plannedMeal';

/** Known grams of sugar and fibre, each with its origin: in 100 g of an ingredient, or in one portion of a one-off meal. */
export type SugarFibre = Partial<Record<SugarFibreKey, MicronutrientValue>>;

/** The grams of sugar or fibre in some food, as far as they are known. */
export interface SugarFibreAmount {
    amount: number;
    /** Whether an estimate is part of it. */
    hasEstimate: boolean;
    /** False when a part of the food has no value, so there may be more. */
    isComplete: boolean;
}

/** The sugar and fibre of some food; one that is missing is unknown. */
export type SugarFibreAmounts = Partial<Record<SugarFibreKey, SugarFibreAmount>>;

/** An ingredient as these sums need it. */
export interface SugarFibreIngredient {
    id: number;
    sugarFibre?: SugarFibre;
}

/**
 * Stored values read back. Whatever is unreadable counts as unknown.
 * @param stored - The stored value, already parsed
 * @returns The readable values
 */
export const readSugarFibre = (stored: unknown): SugarFibre => readNutrientValues(stored, SUGAR_FIBRE_KEYS);

// The amounts an eaten meal's record holds; whatever is unreadable counts as unknown.
const readAmounts = (stored: unknown): SugarFibreAmounts => {
    const amounts: SugarFibreAmounts = {};
    if (typeof stored !== 'object' || stored === null) return amounts;
    for (const key of SUGAR_FIBRE_KEYS) {
        const entry = (stored as Record<string, unknown>)[key];
        if (typeof entry !== 'object' || entry === null) continue;
        const { amount, hasEstimate, isComplete } = entry as Record<string, unknown>;
        if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) continue;
        amounts[key] = { amount, hasEstimate: hasEstimate === true, isComplete: isComplete === true };
    }
    return amounts;
};

// What some ingredient lines hold. A line without a value, or whose ingredient was deleted, leaves the sum incomplete.
const linesSugarFibre = (lines: readonly IngredientLine[], ingredients: readonly SugarFibreIngredient[]): SugarFibreAmounts => {
    const values = new Map(ingredients.map(ingredient => [ingredient.id, readSugarFibre(ingredient.sugarFibre)]));
    const amounts: SugarFibreAmounts = {};
    for (const key of SUGAR_FIBRE_KEYS) {
        const sum: SugarFibreAmount = { amount: 0, hasEstimate: false, isComplete: true };
        let isKnown = false;
        for (const line of lines) {
            const value = values.get(line.ingredientId)?.[key];
            if (!value) {
                sum.isComplete = false;
                continue;
            }
            isKnown = true;
            sum.amount += value.amount * (line.grams / GRAMS_PER_100G);
            if (value.origin === 'estimate') sum.hasEstimate = true;
        }
        if (isKnown) amounts[key] = sum;
    }
    return amounts;
};

const oneOffAmounts = (values: SugarFibre): SugarFibreAmounts => {
    const amounts: SugarFibreAmounts = {};
    for (const key of SUGAR_FIBRE_KEYS) {
        const value = values[key];
        if (value) amounts[key] = { amount: value.amount, hasEstimate: value.origin === 'estimate', isComplete: true };
    }
    return amounts;
};

/**
 * The sugar and fibre of a planned meal for the portions it stands for: a one-off by its own
 * values, an eaten meal by its record (ADR 0055), a dish by its ingredients, tuned or not.
 * One portion of an untouched meal is one portion of the dish.
 * @param meal - The planned meal's portions, tuning, one-off values and record
 * @param dish - Its dish, or undefined for a one-off or a deleted dish
 * @param ingredients - The ingredients the dish may use
 * @returns The amounts; what is unknown is missing
 */
export const mealSugarFibre = (
    meal: PlannedMealContent,
    dish: PlannedDish | null | undefined,
    ingredients: readonly SugarFibreIngredient[],
): SugarFibreAmounts => {
    let onePortion: SugarFibreAmounts = {};
    if (meal.oneOff) onePortion = oneOffAmounts(readSugarFibre(meal.oneOff.sugarFibre));
    else if (meal.eaten) onePortion = readAmounts(meal.eaten.sugarFibre);
    // A synced dish may be damaged and have no list of ingredients.
    else if (dish && Array.isArray(dish.ingredients)) onePortion = linesSugarFibre(tunedPortionLines(dish, meal.tuning), ingredients);

    const portions = normalizeServings(meal.servingsEaten);
    const amounts: SugarFibreAmounts = {};
    for (const key of SUGAR_FIBRE_KEYS) {
        const portion = onePortion[key];
        if (portion) amounts[key] = { ...portion, amount: portion.amount * portions };
    }
    return amounts;
};

/** The sugar or fibre of some days, on average per day with meals. */
export interface SugarFibreSum {
    /** In g; null while no meal has a value. */
    amount: number | null;
    hasEstimate: boolean;
    /** How many meals have no value, or one for a part of their ingredients only. */
    mealsWithoutValue: number;
}

/** Sugar and fibre of some days, as the average of the days with meals. */
export interface SugarFibreSummary {
    sums: Record<SugarFibreKey, SugarFibreSum>;
    mealCount: number;
}

/**
 * Adds up the sugar and fibre of some days, on average per day with meals. Days without any meal
 * are left out, as with the vitamins and minerals.
 * @param days - Each day's meals, by their amounts
 * @returns The sums, and how many meals miss from them
 */
export const sumSugarFibre = (days: readonly (readonly SugarFibreAmounts[])[]): SugarFibreSummary => {
    const plannedDays = days.filter(meals => meals.length > 0);
    const meals = plannedDays.flat();
    const sumOf = (key: SugarFibreKey): SugarFibreSum => {
        const sum: SugarFibreSum = { amount: null, hasEstimate: false, mealsWithoutValue: 0 };
        for (const meal of meals) {
            const known = meal[key];
            if (known) {
                sum.amount = (sum.amount ?? 0) + known.amount / plannedDays.length;
                if (known.hasEstimate) sum.hasEstimate = true;
            }
            if (!known?.isComplete) sum.mealsWithoutValue += 1;
        }
        return sum;
    };
    return { sums: { sugar: sumOf('sugar'), fibre: sumOf('fibre') }, mealCount: meals.length };
};

/** A planned meal of a day's plan, as the sums need it. */
export type SugarFibreMeal = PlannedMealContent & { dishId: number | null };

/**
 * The sugar and fibre of some days' plans, on average per day with meals.
 * @param days - Each day's meals by slot
 * @param dishes - The dishes the meals may use
 * @param ingredients - The ingredients the dishes may use
 * @returns The sums, and how many meals miss from them
 */
export const summarizeSugarFibre = (
    days: readonly Readonly<Record<string, readonly SugarFibreMeal[]>>[],
    dishes: readonly (PlannedDish & { id: number })[],
    ingredients: readonly SugarFibreIngredient[],
): SugarFibreSummary => {
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));
    return sumSugarFibre(days.map(plan => Object.values(plan).flat().map(
        meal => mealSugarFibre(meal, meal.dishId === null ? undefined : dishesById.get(meal.dishId), ingredients),
    )));
};

/** What a day's sugar and fibre are held against, in g. */
export interface SugarFibreTargets {
    /** The most sugar. */
    sugar: number;
    /** The least fibre. */
    fibre: number;
}

/**
 * The most sugar and the least fibre for a day. The sugar follows the day's energy target; the fibre is the same for every adult.
 * @param calories - The day's energy target in kcal
 * @param age - The person's age, or null when it is unknown
 * @returns The two amounts in g, or null for minors, whom the sources do not mean
 */
export const sugarFibreTargets = (calories: number, age: number | null): SugarFibreTargets | null => {
    if (age !== null && age < ADULT_AGE) return null;
    return { sugar: Math.round(SUGAR_LIMIT_GRAMS * calories / SUGAR_LIMIT_CALORIES), fibre: FIBRE_MINIMUM_GRAMS };
};
