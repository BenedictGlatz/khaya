import { mealEntryNutrition, normalizeServings, sumNutrition } from '@core/calculations';
import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:mealPlans');

// ==================== MEAL PLANS ====================

/**
 * Adds a dish to a meal slot for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {string} mealSlot - The meal slot identifier
 * @param {number} dishId - The dish ID to assign
 * @param {number} [servingsEaten] - Portions of that dish this entry represents
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveMealPlanItemToDB = async (date, mealSlot, dishId, servingsEaten = 1) => {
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
 * @param {string} date - The date string (YYYY-MM-DD)
 * @returns {Promise<object>} Object mapping meal slots to arrays of dish entries
 */
export const getMealPlanForDateFromDB = async (date) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT mp.id, mp.date, mp.meal_slot, mp.dish_id,
                   mp.servings_eaten, mp.consumed_at, d.name as dish_name,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat, 
                   d.total_price, d.servings
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date = ?
        `, [date]);

        // Group dishes by slot into arrays
        const mealPlan = {};
        for (const row of rows) {
            if (!mealPlan[row.meal_slot]) {
                mealPlan[row.meal_slot] = [];
            }
            // Nutrition is reported for the portions this entry represents,
            // never for the whole recipe.
            const nutrition = mealEntryNutrition(row, row.servings_eaten);
            mealPlan[row.meal_slot].push({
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
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<object>} Nested object mapping dates to slots to dish arrays
 */
export const getMealPlanForWeekFromDB = async (startDate, endDate) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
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
        const weekPlan = {};
        for (const row of rows) {
            if (!weekPlan[row.date]) {
                weekPlan[row.date] = {};
            }
            if (!weekPlan[row.date][row.meal_slot]) {
                weekPlan[row.date][row.meal_slot] = [];
            }
            const weekNutrition = mealEntryNutrition(row, row.servings_eaten);
            weekPlan[row.date][row.meal_slot].push({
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
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {string} mealSlot - The meal slot identifier
 * @param {string|null} [entryId] - Specific entry row ID to delete; if null, deletes entire slot
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteMealPlanItemFromDB = async (date, mealSlot, entryId = null) => {
    try {
        const database = await getDatabase();
        if (entryId !== null) {
            // Delete specific entry by its unique row id
            await database.runAsync(
                'DELETE FROM meal_plans WHERE id = ?',
                [parseInt(entryId)],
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
 * @param {string} entryId - The meal_plans row id
 * @returns {Promise<string|null|false>} New consumed_at timestamp, null if cleared, false on error
 */
export const toggleMealConsumedInDB = async (entryId) => {
    try {
        const database = await getDatabase();
        const row = await database.getFirstAsync(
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
 * @param {string} entryId - The meal_plans row id
 * @param {number} servingsEaten - Portions eaten; may be fractional
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateMealServingsInDB = async (entryId, servingsEaten) => {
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
 * @param {string} date - The date string (YYYY-MM-DD)
 * @returns {Promise<object>} Planned and consumed totals plus the day's entries
 */
export const getDayNutritionFromDB = async (date) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(`
            SELECT mp.id, mp.meal_slot, mp.servings_eaten, mp.consumed_at,
                   d.name as dish_name, d.servings,
                   d.total_calories, d.total_protein, d.total_carbs, d.total_fat, d.total_price
            FROM meal_plans mp
            JOIN dishes d ON mp.dish_id = d.id
            WHERE mp.date = ?
            ORDER BY mp.id
        `, [date]);

        const entries = rows.map((row) => ({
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
