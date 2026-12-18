import { isTuned, normalizeServings, sumNutrition, toPlannedDishPortions } from '@core/calculations';
import { getDatabase } from './connection';
import { loadPlannedMeals } from './plannedMealRows';
import { createLogger } from '@core/logger';
import type {
    ConsumedChangeResult, DayMealPlan, DayNutrition, DayNutritionEntry, ISODate, MealSlot, MealTuning, OneOffMeal,
    PlannedDishUse, WeekMealPlan,
} from '../types';

const logger = createLogger('DB:mealPlans');

// ==================== MEAL PLANS ====================

/**
 * Adds a dish to a meal slot for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param dishId - The dish ID to assign
 * @param [servingsEaten] - Portions of that dish this entry represents
 * @param [tuning] - Grams per portion that differ from the dish (ADR 0019)
 * @returns True if saved successfully, false on error
 */
export const saveMealPlanItemToDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    dishId: number,
    servingsEaten = 1,
    tuning?: MealTuning,
): Promise<boolean> => {
    try {
        const database = await getDatabase();
        // Use INSERT without REPLACE to allow multiple dishes per slot
        const inserted = await database.runAsync(
            `INSERT INTO meal_plans (date, meal_slot, dish_id, servings_eaten) VALUES (?, ?, ?, ?)`,
            [date, mealSlot, dishId, normalizeServings(servingsEaten)],
        );
        if (isTuned(tuning)) return setMealTuningInDB(String(inserted.lastInsertRowId), tuning);
        return true;
    } catch (error) {
        logger.error('Error saving meal plan item:', error);
        return false;
    }
};

/**
 * Adds a one-off meal, one without a dish, to a meal slot for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param meal - Its name and the nutrition of one portion
 * @param [servingsEaten] - Portions this entry represents
 * @returns True if saved successfully, false on error
 */
export const saveOneOffMealToDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    meal: OneOffMeal,
    servingsEaten = 1,
): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.runAsync(
            `INSERT INTO meal_plans (date, meal_slot, dish_id, servings_eaten,
                one_off_name, one_off_calories, one_off_protein, one_off_carbs, one_off_fat)
             VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
            [date, mealSlot, normalizeServings(servingsEaten), meal.name, meal.calories, meal.protein, meal.carbs, meal.fat],
        );
        return true;
    } catch (error) {
        logger.error('Error saving one-off meal:', error);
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
        const mealPlan: DayMealPlan = {};
        for (const { mealSlot, entry } of await loadPlannedMeals(database, 'mp.date = ?', [date])) {
            (mealPlan[mealSlot] ??= []).push(entry);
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
        const weekPlan: WeekMealPlan = {};
        const meals = await loadPlannedMeals(database, 'mp.date >= ? AND mp.date <= ?', [startDate, endDate]);
        for (const { date, mealSlot, entry } of meals) {
            // The week view does not report the recipe's portion count.
            const { servings: _servings, ...weekEntry } = entry;
            ((weekPlan[date] ??= {})[mealSlot] ??= []).push(weekEntry);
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
            const id = parseInt(entryId, 10);
            await database.runAsync('DELETE FROM meal_plan_tuning WHERE meal_plan_id = ?', [id]);
            await database.runAsync('DELETE FROM meal_plans WHERE id = ?', [id]);
        } else {
            // Delete entire slot (backward compatibility)
            // Foreign keys are not enforced, so the tuned amounts go first, by hand.
            await database.runAsync(
                'DELETE FROM meal_plan_tuning WHERE meal_plan_id IN (SELECT id FROM meal_plans WHERE date = ? AND meal_slot = ?)',
                [date, mealSlot],
            );
            await database.runAsync('DELETE FROM meal_plans WHERE date = ? AND meal_slot = ?', [date, mealSlot]);
        }
        return true;
    } catch (error) {
        logger.error('Error deleting meal plan item:', error);
        return false;
    }
};

/**
 * Ticks planned meals off as eaten, or unticks them, in one transaction.
 * Entries already in that state stay as they are.
 * @param entryIds - The meal_plans row ids
 * @param consumed - True to tick off, false to untick
 * @returns The dishes of the entries whose tick changed (one-off meals left out), false on error
 */
export const setMealsConsumedInDB = async (entryIds: readonly string[], consumed: boolean): Promise<ConsumedChangeResult> => {
    try {
        const database = await getDatabase();
        const consumedAt = consumed ? new Date().toISOString() : null;
        const changed: PlannedDishUse[] = [];
        await database.withTransactionAsync(async () => {
            for (const entryId of entryIds) {
                const row = await database.getFirstAsync<{ consumed_at: string | null; dish_id: number | null; servings_eaten: number }>(
                    'SELECT consumed_at, dish_id, servings_eaten FROM meal_plans WHERE id = ?',
                    [entryId],
                );
                if (!row || Boolean(row.consumed_at) === consumed) continue;
                await database.runAsync('UPDATE meal_plans SET consumed_at = ? WHERE id = ?', [consumedAt, entryId]);
                if (row.dish_id === null) continue;

                // The meal's tuning, so the stock follows its tuned amounts.
                const tuningRows = await database.getAllAsync<{ ingredient_id: number; grams: number }>(
                    'SELECT ingredient_id, grams FROM meal_plan_tuning WHERE meal_plan_id = ?',
                    [entryId],
                );
                const tuning: MealTuning = {};
                for (const tuned of tuningRows) tuning[String(tuned.ingredient_id)] = tuned.grams;
                changed.push(toPlannedDishPortions(row.dish_id, row.servings_eaten, tuning));
            }
        });
        return changed;
    } catch (error) {
        logger.error('Error setting meals consumed:', error);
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
 * Sets the grams per portion in which a planned dish differs from its dish,
 * or clears them so it is the dish again.
 * @param entryId - The meal_plans row id
 * @param tuning - Ingredient id → grams per portion, or null to clear
 * @returns True if updated successfully, false on error
 */
export const setMealTuningInDB = async (entryId: string, tuning: MealTuning | null): Promise<boolean> => {
    try {
        const database = await getDatabase();
        const id = parseInt(entryId, 10);
        await database.withTransactionAsync(async () => {
            await database.runAsync('DELETE FROM meal_plan_tuning WHERE meal_plan_id = ?', [id]);
            if (!isTuned(tuning)) return;
            for (const [ingredientId, grams] of Object.entries(tuning)) {
                await database.runAsync(
                    'INSERT INTO meal_plan_tuning (meal_plan_id, ingredient_id, grams) VALUES (?, ?, ?)',
                    [id, Number(ingredientId), grams],
                );
            }
        });
        return true;
    } catch (error) {
        logger.error('Error setting meal tuning:', error);
        return false;
    }
};

/**
 * Marks a planned meal as cooked on its own day, or takes it from the day
 * before's meal prep again (ADR 0023).
 * @param entryId - The meal_plans row id
 * @param freshlyCooked - True when it is cooked fresh that day
 * @returns True if updated successfully, false on error
 */
export const setMealFreshlyCookedInDB = async (entryId: string, freshlyCooked: boolean): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.runAsync('UPDATE meal_plans SET freshly_cooked = ? WHERE id = ?', [freshlyCooked ? 1 : 0, entryId]);
        return true;
    } catch (error) {
        logger.error('Error marking a meal cooked fresh:', error);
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
        const meals = await loadPlannedMeals(database, 'mp.date = ?', [date]);
        const entries: DayNutritionEntry[] = meals.map(({ mealSlot, entry }) => ({
            entryId: entry.entryId,
            mealSlot,
            dishName: entry.dishName,
            servingsEaten: entry.servingsEaten,
            consumedAt: entry.consumedAt,
            calories: entry.calories,
            protein: entry.protein,
            carbs: entry.carbs,
            fat: entry.fat,
            price: entry.price,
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
