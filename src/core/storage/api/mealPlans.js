import {
    bulkUpdateIngredientStockInDB,
    deleteMealPlanItemFromDB,
    getDayNutritionFromDB,
    getMealPlanForDateFromDB,
    getMealPlanForWeekFromDB,
    getRawMealPlansForRangeFromDB,
    saveMealPlanItemToDB,
    toggleMealConsumedInDB,
    updateMealServingsInDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== MEAL PLANS ====================

/**
 * Save a meal plan item for a specific date and slot.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {string} mealSlot - Meal slot identifier (e.g. 'breakfast', 'lunch')
 * @param {number} dishId - ID of the dish to assign
 * @param {number} [servingsEaten] - Portions of that dish this entry represents
 * @returns {Promise<*>} Save result
 */
export const saveMealPlanItem = async (date, mealSlot, dishId, servingsEaten = 1) => {
    await ensureDbInitialized();
    return saveMealPlanItemToDB(date, mealSlot, dishId, servingsEaten);
};

/**
 * Mark a planned meal as eaten, or undo that mark.
 * @param {string} entryId - Meal plan entry identifier
 * @returns {Promise<string|null|false>} New consumedAt timestamp, null if cleared, false on error
 */
export const toggleMealConsumed = async (entryId) => {
    await ensureDbInitialized();
    return toggleMealConsumedInDB(entryId);
};

/**
 * Set how many portions of its dish a planned meal entry represents.
 * @param {string} entryId - Meal plan entry identifier
 * @param {number} servingsEaten - Portions eaten; may be fractional
 * @returns {Promise<boolean>} True if updated successfully
 */
export const updateMealServings = async (entryId, servingsEaten) => {
    await ensureDbInitialized();
    return updateMealServingsInDB(entryId, servingsEaten);
};

/**
 * Get a day's planned and actually-eaten nutrition totals.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @returns {Promise<object>} Object with date, entries, planned and consumed totals
 */
export const getDayNutrition = async (date) => {
    await ensureDbInitialized();
    return getDayNutritionFromDB(date);
};

/**
 * Get the meal plan for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @returns {Promise<object>} Meal plan for the date
 */
export const getMealPlanForDate = async (date) => {
    await ensureDbInitialized();
    return getMealPlanForDateFromDB(date);
};

/**
 * Get the meal plan for a week range.
 * @param {string} startDate - Week start date in 'YYYY-MM-DD' format
 * @param {string} endDate - Week end date in 'YYYY-MM-DD' format
 * @returns {Promise<object>} Meal plans for the week
 */
export const getMealPlanForWeek = async (startDate, endDate) => {
    await ensureDbInitialized();
    return getMealPlanForWeekFromDB(startDate, endDate);
};

/**
 * Delete a meal plan item.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {string} mealSlot - Meal slot identifier
 * @param {number|null} [dishId] - Optional dish ID to delete specifically
 * @returns {Promise<*>} Delete result
 */
export const deleteMealPlanItem = async (date, mealSlot, dishId = null) => {
    await ensureDbInitialized();
    return deleteMealPlanItemFromDB(date, mealSlot, dishId);
};

/**
 * Get raw meal plan data for a date range.
 * @param {string} startDate - Range start date in 'YYYY-MM-DD' format
 * @param {string} endDate - Range end date in 'YYYY-MM-DD' format
 * @returns {Promise<Array>} Raw meal plan rows
 */
export const getRawMealPlansForRange = async (startDate, endDate) => {
    await ensureDbInitialized();
    return getRawMealPlansForRangeFromDB(startDate, endDate);
};

/**
 * Bulk update ingredient stock levels.
 * @param {Array} updates - Array of {id, grams} stock updates
 * @returns {Promise<*>} Update result
 */
export const bulkUpdateIngredientStock = async (updates) => {
    await ensureDbInitialized();
    return bulkUpdateIngredientStockInDB(updates);
};
