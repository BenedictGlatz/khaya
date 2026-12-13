import { mealEntryNutrition, normalizeServings, sumNutrition } from '@core/calculations';
import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import type {
    DayMealPlan, DayNutrition, DayNutritionEntry, ISODate, MealSlot, ToggleConsumedResult, WeekMealPlan,
} from '../types';

const logger = createLogger('DB:mealPlans');

/** A `meal_plans` row joined with the dish's totals, as the queries below select it. */
interface MealPlanJoinRow {
    id: number;
    date: string;
    meal_slot: string;
    dish_id: number;
    servings_eaten: number | null;
    consumed_at: string | null;
    dish_name: string;
    servings: number;
    total_calories: number;
    total_protein: number;
    total_carbs: number;
    total_fat: number;
    total_price: number;
}

// ==================== MEAL PLANS ====================

/**
 * Adds a dish to a meal slot for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param dishId - The dish ID to assign
 * @param [servingsEaten] - Portions of that dish this entry represents
 * @returns True if saved successfully, false on error
 */
export const saveMealPlanItemToDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    dishId: number,
    servingsEaten = 1,
): Promise<boolean> => {
    try {
        const database = await getDatabase();
        // Use INSERT without REPLACE to allow multiple dishes per slot
        await database.runAsync(
            `INSERT INTO meal_plans (date, meal_slot, dish_id, servings_eaten) VALUES (?, ?, ?, ?)`,
            [date, mealSlot, dishId, normalizeServings(servingsEaten)],
        );
        return true;
    } catch (error) {
        logger.error('Error saving meal plan item:', error);
        return false;
    }
};

/**
 * Loads the meal plan for a specific date, grouped by meal slot.
 * @param date - The date string (YYYY-MM-DD)
 * @returns Object mapping meal slots to arrays of dish entries
 */
export const getMealPlanForDateFromDB = async (date: ISODate): Promise<DayMealPlan> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<MealPlanJoinRow>(`
            SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id,
                   mp.servings_eaten, mp.consumed_at, d.name as dish_name,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat,
                   d.total_price, d.servings
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date = ?
        `, [date]);

        // Group dishes by slot into arrays
        const mealPlan: DayMealPlan = {};
        for (const row of rows) {
            // Nutrition is reported for the portions this entry represents,
            // never for the whole recipe.
            const nutrition = mealEntryNutrition(row, row.servings_eaten);
            (mealPlan[row.meal_slot] ??= []).push({
                entryId: row.id.toString(), // Use row id as unique entry identifier
                dishId: row.dish_id,
                dishName: row.dish_name,
                ...nutrition,
                servings: row.servings,
                servingsEaten: normalizeServings(row.servings_eaten),
                consumedAt: row.consumed_at || null,
            });
        }
        return mealPlan;
    } catch (error) {
        logger.error('Error loading meal plan:', error);
        return {};
    }
};

/**
 * Loads meal plans for a date range, grouped by date and meal slot.
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns Nested object mapping dates to slots to dish arrays
 */
export const getMealPlanForWeekFromDB = async (startDate: ISODate, endDate: ISODate): Promise<WeekMealPlan> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<MealPlanJoinRow>(`
            SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id,
                   mp.servings_eaten, mp.consumed_at, d.name as dish_name,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat,
                   d.total_price, d.servings
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date >= ? AND mp.date <= ?
            ORDER BY mp.date
        `, [startDate, endDate]);

        // Group dishes by date and slot into arrays
        const weekPlan: WeekMealPlan = {};
        for (const row of rows) {
            const day = (weekPlan[row.date] ??= {});
            const weekNutrition = mealEntryNutrition(row, row.servings_eaten);
            (day[row.meal_slot] ??= []).push({
                entryId: row.id.toString(),
                dishId: row.dish_id,
                dishName: row.dish_name,
                servingsEaten: normalizeServings(row.servings_eaten),
                consumedAt: row.consumed_at || null,
                ...weekNutrition,
            });
        }
        return weekPlan;
    } catch (error) {
        logger.error('Error loading week meal plan:', error);
        return {};
    }
};

/**
 * Deletes a meal plan entry by specific entry ID or all entries for a date/slot.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param [entryId] - Specific entry row ID to delete; if null, deletes entire slot
 * @returns True if deleted successfully, false on error
 */
export const deleteMealPlanItemFromDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    entryId: string | null = null,
): Promise<boolean> => {
    try {
        const database = await getDatabase();
        if (entryId !== null) {
            // Delete specific entry by its unique row id
            await database.runAsync(
                'DELETE FROM meal_plans WHERE id = ?',
                [parseInt(entryId, 10)],
            );
        } else {
            // Delete entire slot (backward compatibility)
            await database.runAsync(
                'DELETE FROM meal_plans WHERE date = ? AND meal_slot = ?',
                [date, mealSlot],
            );
        }
        return true;
    } catch (error) {
        logger.error('Error deleting meal plan item:', error);
        return false;
    }
};

/**
 * Marks a planned meal entry as eaten, or clears the mark if it was already set.
 * @param entryId - The meal_plans row id
 * @returns New consumed_at timestamp, null if cleared, false on error
 */
export const toggleMealConsumedInDB = async (entryId: string): Promise<ToggleConsumedResult> => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync<{ consumed_at: string | null }>(
            'SELECT consumed_at FROM meal_plans WHERE id = ?',
            [entryId],
        );
        if (!row) return false;

        // Toggle: an entry that carries a timestamp goes back to merely planned.
        const nextValue = row.consumed_at ? null : new Date().toISOString();
        await database.runAsync(
            'UPDATE meal_plans SET consumed_at = ? WHERE id = ?',
            [nextValue, entryId],
        );
        return nextValue;
    } catch (error) {
        logger.error('Error toggling meal consumption:', error);
        return false;
    }
};

/**
 * Sets how many portions of its dish a planned meal entry represents.
 * @param entryId - The meal_plans row id
 * @param servingsEaten - Portions eaten; may be fractional
 * @returns True if updated successfully, false on error
 */
export const updateMealServingsInDB = async (entryId: string, servingsEaten: number): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            'UPDATE meal_plans SET servings_eaten = ? WHERE id = ?',
            [normalizeServings(servingsEaten), entryId],
        );
        return true;
    } catch (error) {
        logger.error('Error updating meal servings:', error);
        return false;
    }
};

/**
 * Totals a day's planned and actually-eaten nutrition.
 * @param date - The date string (YYYY-MM-DD)
 * @returns Planned and consumed totals plus the day's entries
 */
export const getDayNutritionFromDB = async (date: ISODate): Promise<DayNutrition> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<Omit<MealPlanJoinRow, 'date' | 'dish_id'>>(`
            SELECT mp.id, mp.meal_slot, mp.servings_eaten, mp.consumed_at,
                   d.name as dish_name, d.servings,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat, d.total_price
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date = ?
            ORDER BY mp.id
        `, [date]);

        const entries: DayNutritionEntry[] = rows.map((row) => ({
            entryId: row.id.toString(),
            mealSlot: row.meal_slot,
            dishName: row.dish_name,
            servingsEaten: normalizeServings(row.servings_eaten),
            consumedAt: row.consumed_at || null,
            ...mealEntryNutrition(row, row.servings_eaten),
        }));

        return {
            date,
            entries,
            planned: sumNutrition(entries),
            consumed: sumNutrition(entries.filter((entry) => entry.consumedAt)),
        };
    } catch (error) {
        logger.error('Error loading day nutrition:', error);
        return { date, entries: [], planned: sumNutrition([]), consumed: sumNutrition([]) };
    }
};
