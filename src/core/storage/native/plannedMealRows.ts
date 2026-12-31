// Reading planned meals out of SQLite: a meal_plans row with its dish's
// totals, any tuned amounts from meal_plan_tuning, or its one-off values
// (ADR 0019). Shared by the day, week and day-totals queries.
import type { SQLiteDatabase } from 'expo-sqlite';
import { normalizeServings, plannedMealNutrition, readEatenMeal, recordToShow } from '@core/calculations';
import type { EatenMeal, IngredientLine, PlannedDish } from '@core/calculations';
import { loadAllIngredientsFromDB, parseSugarFibre } from './ingredients';
import type { MealPlanEntry, MealSlot, MealTuning, OneOffMeal } from '../types';

/** A `meal_plans` row with its dish's totals; the dish columns are empty for a one-off meal. */
interface MealPlanJoinRow {
    id: number;
    date: string;
    meal_slot: string;
    dish_id: number | null;
    servings_eaten: number | null;
    consumed_at: string | null;
    freshly_cooked: number | null;
    eaten_json: string | null;
    one_off_name: string | null;
    one_off_calories: number | null;
    one_off_protein: number | null;
    one_off_carbs: number | null;
    one_off_fat: number | null;
    one_off_sugar_fibre_json: string | null;
    dish_name: string | null;
    servings: number | null;
    total_calories: number | null;
    total_protein: number | null;
    total_carbs: number | null;
    total_fat: number | null;
    total_price: number | null;
}

/** A planned meal with the day and slot it is planned for. */
export interface PlannedMealRow {
    date: string;
    mealSlot: MealSlot;
    entry: MealPlanEntry;
}

// "?, ?, ?" for a list of values bound to an IN (...) clause.
const placeholders = (count: number): string => new Array(count).fill('?').join(', ');

/**
 * The tuned amounts of some planned meals.
 * @param database - The open database
 * @param mealPlanIds - The meal_plans ids to look up
 * @returns Tuning by meal_plans id; meals without any are absent
 */
const loadTunings = async (database: SQLiteDatabase, mealPlanIds: number[]): Promise<Map<number, MealTuning>> => {
    const tunings = new Map<number, MealTuning>();
    if (mealPlanIds.length === 0) return tunings;
    const rows = await database.getAllAsync<{ meal_plan_id: number; ingredient_id: number; grams: number }>(
        `SELECT meal_plan_id, ingredient_id, grams FROM meal_plan_tuning WHERE meal_plan_id IN (${placeholders(mealPlanIds.length)})`,
        mealPlanIds,
    );
    for (const row of rows) {
        const tuning = tunings.get(row.meal_plan_id) ?? {};
        tuning[String(row.ingredient_id)] = row.grams;
        tunings.set(row.meal_plan_id, tuning);
    }
    return tunings;
};

/**
 * The ingredient lines of some dishes.
 * @param database - The open database
 * @param dishIds - The dishes to look up
 * @returns Lines by dish id
 */
const loadDishLines = async (database: SQLiteDatabase, dishIds: number[]): Promise<Map<number, IngredientLine[]>> => {
    const lines = new Map<number, IngredientLine[]>();
    if (dishIds.length === 0) return lines;
    const rows = await database.getAllAsync<{ dish_id: number; ingredient_id: number; grams: number }>(
        `SELECT dish_id, ingredient_id, grams FROM dish_ingredients WHERE dish_id IN (${placeholders(dishIds.length)})`,
        dishIds,
    );
    for (const row of rows) {
        const dishLines = lines.get(row.dish_id) ?? [];
        dishLines.push({ ingredientId: row.ingredient_id, grams: row.grams });
        lines.set(row.dish_id, dishLines);
    }
    return lines;
};

/**
 * A row's one-off values, if it is a one-off meal.
 * @param row - The row
 * @returns The one-off meal, or undefined for a planned dish
 */
const oneOffOf = (row: MealPlanJoinRow): OneOffMeal | undefined => {
    if (row.dish_id !== null || row.one_off_name === null) return undefined;
    return {
        name: row.one_off_name,
        calories: row.one_off_calories ?? 0,
        protein: row.one_off_protein ?? 0,
        carbs: row.one_off_carbs ?? 0,
        fat: row.one_off_fat ?? 0,
        ...(row.one_off_sugar_fibre_json ? { sugarFibre: parseSugarFibre(row.one_off_sugar_fibre_json) } : {}),
    };
};

/**
 * The record of what a meal was when it was eaten, read from its column (ADR 0055).
 * @param json - The `eaten_json` column
 * @returns The record, or undefined when there is none or it is unreadable
 */
export const parseEatenMeal = (json: string | null): EatenMeal | undefined => {
    if (!json) return undefined;
    try {
        return readEatenMeal(JSON.parse(json));
    } catch {
        return undefined;
    }
};

/**
 * Loads the planned meals some days hold, each with its nutrition for the
 * portions it stands for; an eaten one as it was then (ADR 0055). Meals whose
 * dish was deleted are left out unless they have that record.
 * @param database - The open database
 * @param where - The SQL condition on `mp` (meal_plans), e.g. 'mp.date = ?'
 * @param params - The values bound to it
 * @returns The meals in id order, with their date and slot
 */
export const loadPlannedMeals = async (database: SQLiteDatabase, where: string, params: string[]): Promise<PlannedMealRow[]> => {
    const rows = await database.getAllAsync<MealPlanJoinRow>(`
        SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id, mp.servings_eaten, mp.consumed_at, mp.freshly_cooked, mp.eaten_json,
               mp.one_off_name, mp.one_off_calories, mp.one_off_protein, mp.one_off_carbs, mp.one_off_fat, mp.one_off_sugar_fibre_json,
               d.name as dish_name, d.servings,
               d.total_calories, d.total_protein, d.total_carbs, d.total_fat, d.total_price
        FROM meal_plans mp
        LEFT JOIN dishes d ON mp.dish_id = d.id
        WHERE ${where}
        ORDER BY mp.date, mp.id
    `, params);

    // A tuned meal is worked out from its lines, so only then are the dish's
    // lines and the ingredients needed.
    const tunings = await loadTunings(database, rows.map(row => row.id));
    const tunedDishIds = [...new Set(rows.filter(row => tunings.has(row.id) && row.dish_id !== null).map(row => row.dish_id as number))];
    const dishLines = await loadDishLines(database, tunedDishIds);
    const ingredients = tunedDishIds.length > 0 ? await loadAllIngredientsFromDB() : [];

    const meals: PlannedMealRow[] = [];
    for (const row of rows) {
        const servingsEaten = normalizeServings(row.servings_eaten);
        const consumedAt = row.consumed_at || null;
        const oneOff = oneOffOf(row);

        if (oneOff) {
            meals.push({
                date: row.date,
                mealSlot: row.meal_slot,
                entry: {
                    entryId: row.id.toString(),
                    dishId: null,
                    dishName: oneOff.name,
                    ...plannedMealNutrition({ servingsEaten, oneOff }, undefined, []),
                    servings: 1,
                    servingsEaten,
                    consumedAt,
                    oneOff,
                },
            });
            continue;
        }
        const eaten = recordToShow(parseEatenMeal(row.eaten_json), consumedAt !== null, row.dish_name !== null);
        const dishName = eaten?.name ?? row.dish_name;
        // The dish was deleted without a record (or the row is broken): nothing to show.
        if (row.dish_id === null || dishName === null) continue;

        const tuning = tunings.get(row.id);
        const dish: PlannedDish = {
            servings: normalizeServings(row.servings),
            totalCalories: row.total_calories,
            totalProtein: row.total_protein,
            totalCarbs: row.total_carbs,
            totalFat: row.total_fat,
            totalPrice: row.total_price,
            ingredients: dishLines.get(row.dish_id) ?? [],
        };
        meals.push({
            date: row.date,
            mealSlot: row.meal_slot,
            entry: {
                entryId: row.id.toString(),
                dishId: row.dish_id,
                dishName,
                ...plannedMealNutrition({ servingsEaten, tuning, eaten }, dish, ingredients),
                servings: dish.servings,
                servingsEaten,
                consumedAt,
                ...(tuning ? { tuning } : {}),
                ...(eaten ? { eaten } : {}),
                ...(row.freshly_cooked === 1 ? { freshlyCooked: true as const } : {}),
            },
        });
    }
    return meals;
};
