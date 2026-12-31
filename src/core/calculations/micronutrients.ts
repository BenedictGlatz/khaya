// Vitamins and minerals of planned meals (#528, ADR 0076).
//
// An ingredient may say what 100 g hold of some nutrients. Whatever it does not
// say is UNKNOWN, never 0: the sums carry along how many ingredients had no
// value, so a low figure can be told from a missing one.

import { GRAMS_PER_100G, SUPPLEMENTS_SLOT } from '@core/constants';
import {
    ADULT_AGE, LOW_SHARE_OF_REFERENCE, MICRONUTRIENTS, MICRONUTRIENT_KEYS, POSTMENOPAUSAL_AGE, YOUNG_ADULT_END_AGE,
} from '@core/constants/micronutrients';
import type { MicronutrientKey, UpperLimit } from '@core/constants/micronutrients';
import { normalizeServings } from './mealNutrition';
import { tunedPortionLines } from './plannedMeal';
import type { MealTuning, PlannedDish } from './plannedMeal';

/** Where a value came from: estimated by Claude, or typed by the user. */
export type MicronutrientOrigin = 'estimate' | 'typed';

/** What 100 g of an ingredient hold of one nutrient, in the nutrient's unit. */
export interface MicronutrientValue {
    amount: number;
    origin: MicronutrientOrigin;
}

/** An ingredient's known values per 100 g; a nutrient that is missing is unknown. */
export type Micronutrients = Partial<Record<MicronutrientKey, MicronutrientValue>>;

/**
 * Stored values of some nutrients read back. Whatever is unreadable counts as unknown.
 * @param stored - The stored value, already parsed
 * @param keys - The nutrients to read; others are left out
 * @returns The readable values
 */
export const readNutrientValues = <Key extends string>(stored: unknown, keys: readonly Key[]): Partial<Record<Key, MicronutrientValue>> => {
    const values: Partial<Record<Key, MicronutrientValue>> = {};
    if (typeof stored !== 'object' || stored === null) return values;
    const record = stored as Record<string, unknown>;
    for (const key of keys) {
        const entry = record[key];
        if (typeof entry !== 'object' || entry === null) continue;
        const { amount, origin } = entry as Record<string, unknown>;
        if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) continue;
        // Anything not clearly typed is shown as the weaker of the two.
        values[key] = { amount, origin: origin === 'typed' ? 'typed' : 'estimate' };
    }
    return values;
};

/**
 * Stored vitamins and minerals read back. Whatever is unreadable counts as unknown.
 * @param stored - The stored value, already parsed
 * @returns The readable values
 */
export const readMicronutrients = (stored: unknown): Micronutrients => readNutrientValues(stored, MICRONUTRIENT_KEYS);

/** A planned meal as these sums need it. */
export interface MicronutrientMeal {
    /** Null for a one-off meal, whose ingredients nobody knows. */
    dishId: number | null;
    servingsEaten?: number | null;
    tuning?: MealTuning | null;
    isSupplement: boolean;
}

/** An ingredient as these sums need it. */
export interface MicronutrientIngredient {
    id: number;
    micronutrients?: Micronutrients;
}

/** What the meals hold of one nutrient, per day. */
export interface MicronutrientSum {
    /** From food, and from the supplements slot; null while no ingredient there has a value. */
    food: number | null;
    supplements: number | null;
    /** Whether an estimate is part of it. */
    hasEstimate: boolean;
    /** How many different ingredients have no value for it. */
    withoutValue: number;
}

/** The vitamins and minerals of some days, as the average of the days with meals. */
export interface MicronutrientSummary {
    nutrients: Record<MicronutrientKey, MicronutrientSum>;
    /** How many different ingredients the meals use. */
    ingredientCount: number;
    /** Meals that could not be counted at all: one-off meals, and those of a deleted dish. */
    mealsWithoutRecipe: number;
    /** The days with at least one meal, which the average is taken over. */
    dayCount: number;
}

/**
 * The meals of a day's plan as the sums need them.
 * @param plan - The day's meals by slot
 * @returns The meals, those of the supplements slot marked
 */
export const micronutrientMeals = (plan: Readonly<Record<string, readonly Omit<MicronutrientMeal, 'isSupplement'>[]>>): MicronutrientMeal[] => {
    const meals: MicronutrientMeal[] = [];
    for (const [slot, entries] of Object.entries(plan)) {
        for (const { dishId, servingsEaten, tuning } of entries) {
            meals.push({ dishId, servingsEaten, tuning, isSupplement: slot === SUPPLEMENTS_SLOT });
        }
    }
    return meals;
};

const sumOf = (
    key: MicronutrientKey,
    grams: Record<'food' | 'supplements', ReadonlyMap<number, number>>,
    values: ReadonlyMap<number, Micronutrients>,
    dayCount: number,
): MicronutrientSum => {
    const sum: MicronutrientSum = { food: null, supplements: null, hasEstimate: false, withoutValue: 0 };
    const unknown = new Set<number>();
    for (const from of ['food', 'supplements'] as const) {
        for (const [ingredientId, total] of grams[from]) {
            const value = values.get(ingredientId)?.[key];
            if (!value) {
                unknown.add(ingredientId);
                continue;
            }
            sum[from] = (sum[from] ?? 0) + value.amount * (total / GRAMS_PER_100G) / dayCount;
            if (value.origin === 'estimate') sum.hasEstimate = true;
        }
    }
    sum.withoutValue = unknown.size;
    return sum;
};

/**
 * What some days hold of every nutrient, on average per day with meals. Days
 * without any meal are left out, unlike in the calorie average: an empty
 * day is one not planned yet, and would make every nutrient look low.
 * @param days - Each day's meals
 * @param dishes - The dishes the meals may use
 * @param ingredients - The ingredients the dishes may use
 * @returns The amounts, and what is missing from them
 */
export const summarizeMicronutrients = (
    days: readonly (readonly MicronutrientMeal[])[],
    dishes: readonly (PlannedDish & { id: number })[],
    ingredients: readonly MicronutrientIngredient[],
): MicronutrientSummary => {
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));
    const values = new Map(ingredients.map(ingredient => [ingredient.id, readMicronutrients(ingredient.micronutrients)]));
    const plannedDays = days.filter(meals => meals.length > 0);

    // First the grams of each ingredient over all days, then each nutrient from them.
    const grams = { food: new Map<number, number>(), supplements: new Map<number, number>() };
    let mealsWithoutRecipe = 0;
    for (const meal of plannedDays.flat()) {
        const dish = meal.dishId === null ? undefined : dishesById.get(meal.dishId);
        if (!dish) {
            mealsWithoutRecipe += 1;
            continue;
        }
        const target = meal.isSupplement ? grams.supplements : grams.food;
        const portions = normalizeServings(meal.servingsEaten);
        for (const line of tunedPortionLines(dish, meal.tuning)) {
            target.set(line.ingredientId, (target.get(line.ingredientId) ?? 0) + line.grams * portions);
        }
    }

    const dayCount = plannedDays.length;
    const nutrients = {} as Record<MicronutrientKey, MicronutrientSum>;
    for (const key of MICRONUTRIENT_KEYS) nutrients[key] = sumOf(key, grams, values, dayCount);
    const ingredientCount = new Set([...grams.food.keys(), ...grams.supplements.keys()]).size;
    return { nutrients, ingredientCount, mealsWithoutRecipe, dayCount };
};

/** Whom the amounts are compared for; null for what the profile does not say. */
export interface ReferencePerson {
    gender: string | null;
    age: number | null;
}

/**
 * The reference amount per day for a person.
 * @param key - The nutrient
 * @param person - Their sex and age
 * @returns The amount in the nutrient's unit, or null for minors and where it depends on an unknown sex
 */
export const referenceAmount = (key: MicronutrientKey, { gender, age }: ReferencePerson): number | null => {
    if (age !== null && age < ADULT_AGE) return null;
    const { men, women, below25, womenAfterMenopause } = MICRONUTRIENTS[key].reference;
    if (below25 !== undefined && age !== null && age < YOUNG_ADULT_END_AGE) return below25;
    if (gender === null) return men === women ? men : null;
    // Everything but 'F' goes by the men's figures, as in the calorie target and the profile form.
    if (gender !== 'F') return men;
    return age !== null && age >= POSTMENOPAUSAL_AGE ? womenAfterMenopause ?? women : women;
};

/** How an amount compares with the reference and the upper limit. */
export interface MicronutrientStanding {
    /** Food and supplements together; null while nothing is known. */
    amount: number | null;
    reference: number | null;
    /** Clearly below the reference, as far as the entries say. */
    isLow: boolean;
    /** The upper limit that is passed, or null. */
    passedLimit: UpperLimit | null;
}

/**
 * Compares what the meals hold of a nutrient with the figures for a person.
 * @param key - The nutrient
 * @param sum - What the meals hold per day
 * @param person - Their sex and age
 * @returns How it compares
 */
export const micronutrientStanding = (key: MicronutrientKey, sum: MicronutrientSum, person: ReferencePerson): MicronutrientStanding => {
    const isKnown = sum.food !== null || sum.supplements !== null;
    const amount = isKnown ? (sum.food ?? 0) + (sum.supplements ?? 0) : null;
    const reference = referenceAmount(key, person);
    const isLow = amount !== null && reference !== null && amount < reference * LOW_SHARE_OF_REFERENCE;

    const isMinor = person.age !== null && person.age < ADULT_AGE;
    const limit = isMinor ? null : MICRONUTRIENTS[key].upperLimit;
    // The app cannot tell fortified food from plain food, so "added" means the supplements slot.
    const counted = limit?.counts === 'added' ? sum.supplements : amount;
    const passedLimit = limit && counted !== null && counted > limit.amount ? limit : null;
    return { amount, reference, isLow, passedLimit };
};
