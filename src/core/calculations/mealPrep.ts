/**
 * Meal prep (#241, ADR 0023): which planned meals are cooked together, and how
 * much to cook on the cooking day. Free of storage and React, so the planner
 * and the MCP server find the same preps.
 *
 * The rule: the same dish in the same slot on days that follow each other is
 * cooked once, on the first of those days, unless a meal is marked as cooked
 * fresh on its own day, which starts a new cook there. What is cooked is
 * exactly the planned portions (ADR 0022), each meal with its own tuning.
 * Only a recipe that makes more than one portion is cooked ahead: a muesli or
 * a shake of one portion is made fresh each time, however often it is planned.
 */
import { plannedMealShoppingLines } from './plannedMeal';
import type { IngredientLine, MealTuning, OneOffMeal, PlannedDish } from './plannedMeal';
import { normalizeServings } from './mealNutrition';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';

/** A planned meal as meal prep needs it. */
export interface PrepMeal {
    date: string;
    slot: string;
    entryId: string;
    /** Null for a one-off meal, which is never prepped. */
    dishId: number | null;
    servingsEaten?: number;
    tuning?: MealTuning;
    oneOff?: OneOffMeal;
    /** Cooked on its own day, not taken from the day before. */
    freshlyCooked?: boolean;
}

/** A dish as meal prep needs it: its id, portions and recipe. */
export interface PrepDish extends PlannedDish {
    id: number;
}

/** One cook that covers several days of a dish. */
export interface MealPrep {
    dishId: number;
    slot: string;
    /** The day it is cooked: the first of its days. */
    cookDate: string;
    /** Every day it covers, in order. */
    dates: string[];
    /** The planned meals it covers. */
    entryIds: string[];
    /** Portions to cook: the planned portions of every meal it covers. */
    portions: number;
    /** Grams of each ingredient to cook, over all its meals. */
    lines: IngredientLine[];
}

/** What a planned meal is in a meal prep. */
export type MealPrepRole =
    /**
     * Its day is the cooking day. `previousDate` is set when the meal is marked
     * as cooked fresh though the day before has the same dish in the slot.
     */
    | { kind: 'cook'; prep: MealPrep; previousDate?: string }
    /** Eaten from a prep cooked earlier. */
    | { kind: 'prepped'; prep: MealPrep }
    /** Marked as cooked fresh, though the day before has the same dish in the slot. */
    | { kind: 'fresh'; previousDate: string };

// The calendar day after a date.
const nextDate = (date: string): string => toLocalISODate(addDays(fromLocalISODate(date), 1));

/**
 * Whether a dish can be meal prepped: its recipe makes more than one portion.
 * @param dish - The dish, or undefined for a deleted one
 * @returns True for a recipe of several portions
 */
const isBatchRecipe = (dish: PrepDish | undefined): dish is PrepDish => dish !== undefined && dish.servings > 1;

/** A run of meals of one dish and slot, as it is being built. */
interface OpenRun {
    lastDate: string;
    meals: PrepMeal[];
}

/**
 * Groups planned meals into cooks: the same dish in the same slot on
 * following days is one cook, unless a meal is marked as cooked fresh.
 * @param meals - Planned meals of some days, in any order
 * @returns Every run of meals, a single meal being a run of its own; one-off meals left out
 */
const cookingRuns = (meals: readonly PrepMeal[]): PrepMeal[][] => {
    const sorted = [...meals]
        .filter(meal => meal.dishId !== null && !meal.oneOff)
        .sort((a, b) => a.date.localeCompare(b.date));
    const open = new Map<string, OpenRun>();
    const runs: PrepMeal[][] = [];

    for (const meal of sorted) {
        const key = `${meal.slot}|${meal.dishId}`;
        const run = open.get(key);
        // Joins the run if it is on the run's last day or the day after, and is not cooked fresh.
        const follows = run !== undefined && (meal.date === run.lastDate || meal.date === nextDate(run.lastDate));
        if (run && follows && !meal.freshlyCooked) {
            run.meals.push(meal);
            run.lastDate = meal.date;
            continue;
        }
        const started: OpenRun = { lastDate: meal.date, meals: [meal] };
        open.set(key, started);
        runs.push(started.meals);
    }
    return runs;
};

/**
 * The grams of each ingredient some meals of a dish need, summed.
 * @param meals - The meals
 * @param dish - Their dish
 * @returns One line per ingredient, in order of first use
 */
const summedLines = (meals: readonly PrepMeal[], dish: PrepDish): IngredientLine[] => {
    const grams = new Map<number, number>();
    for (const meal of meals) {
        for (const line of plannedMealShoppingLines(meal, dish)) {
            grams.set(line.ingredientId, (grams.get(line.ingredientId) ?? 0) + line.grams);
        }
    }
    return [...grams].map(([ingredientId, total]) => ({ ingredientId, grams: total }));
};

/**
 * The meal preps among planned meals: runs of the same dish in the same slot
 * over two or more following days, each cooked on its first day.
 * @param meals - Planned meals of some days, in any order
 * @param dishes - All dishes; meals of a deleted dish or of a one-portion recipe are left out
 * @returns The preps, by cooking day
 */
export const findMealPreps = (meals: readonly PrepMeal[], dishes: readonly PrepDish[]): MealPrep[] => {
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));
    const preps: MealPrep[] = [];
    for (const run of cookingRuns(meals)) {
        const first = run[0];
        const dish = first && first.dishId !== null ? dishesById.get(first.dishId) : undefined;
        const dates = [...new Set(run.map(meal => meal.date))];
        if (!first || !isBatchRecipe(dish) || dates.length < 2) continue;

        let portions = 0;
        for (const meal of run) portions += normalizeServings(meal.servingsEaten);
        preps.push({
            dishId: dish.id,
            slot: first.slot,
            cookDate: first.date,
            dates,
            entryIds: run.map(meal => meal.entryId),
            portions,
            lines: summedLines(run, dish),
        });
    }
    return preps.sort((a, b) => a.cookDate.localeCompare(b.cookDate));
};

/**
 * What each planned meal is in a meal prep: on its cooking day, eaten from an
 * earlier cook, or marked as cooked fresh though it could be prepped.
 * @param meals - Planned meals of some days, in any order
 * @param dishes - All dishes
 * @returns Entry id → its role; meals outside any prep and not marked fresh are absent
 */
export const mealPrepRoles = (meals: readonly PrepMeal[], dishes: readonly PrepDish[]): Map<string, MealPrepRole> => {
    const dishesById = new Map(dishes.map(dish => [dish.id, dish]));
    const roles = new Map<string, MealPrepRole>();
    for (const prep of findMealPreps(meals, dishes)) {
        const entriesOnCookDay = new Set(
            meals.filter(meal => meal.date === prep.cookDate && prep.entryIds.includes(meal.entryId)).map(meal => meal.entryId),
        );
        for (const entryId of prep.entryIds) {
            roles.set(entryId, entriesOnCookDay.has(entryId) ? { kind: 'cook', prep } : { kind: 'prepped', prep });
        }
    }

    // A meal marked fresh whose slot had the same dish the day before: it could be undone.
    for (const meal of meals) {
        if (!meal.freshlyCooked || meal.dishId === null || !isBatchRecipe(dishesById.get(meal.dishId))) continue;
        const previousDate = toLocalISODate(addDays(fromLocalISODate(meal.date), -1));
        const before = meals.some(other => other.date === previousDate && other.slot === meal.slot && other.dishId === meal.dishId);
        if (!before) continue;
        const role = roles.get(meal.entryId);
        roles.set(meal.entryId, role?.kind === 'cook' ? { ...role, previousDate } : { kind: 'fresh', previousDate });
    }
    return roles;
};
