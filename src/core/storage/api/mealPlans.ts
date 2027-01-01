import {
    bulkUpdateIngredientStockInDB,
    deleteMealPlanItemFromDB,
    getDayNutritionFromDB,
    getMealPlanForDateFromDB,
    getMealPlanForWeekFromDB,
    getRawMealPlansForRangeFromDB,
    saveMealPlanItemToDB,
    saveOneOffMealToDB,
    setMealTuningInDB,
    setMealFreshlyCookedInDB,
    keepEatenMealsInDB,
    loadAllDishesFromDB,
    loadAllIngredientsFromDB,
    setMealsConsumedInDB,
    updateMealServingsInDB,
} from '../database';
import { stockAfterMeals } from '@core/calculations';
import { announceDayChange } from './dayEvents';
import { ensureDbInitialized } from './ensureDb';
import type {
    DayMealPlan, DayNutrition, ISODate, MealSlot, MealTuning, OneOffMeal, PlannedDishUse, StockUpdate, WeekMealPlan,
} from '../types';

// ==================== MEAL PLANS ====================

/**
 * Save a meal plan item for a specific date and slot.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param mealSlot - Meal slot identifier (e.g. 'breakfast', 'lunch')
 * @param dishId - ID of the dish to assign
 * @param [servingsEaten] - Portions of that dish this entry represents
 * @param [tuning] - Grams per portion that differ from the dish (ADR 0019)
 * @returns Save result
 */
export const saveMealPlanItem = async (
    date: ISODate,
    mealSlot: MealSlot,
    dishId: number,
    servingsEaten = 1,
    tuning?: MealTuning,
): Promise<boolean> => {
    await ensureDbInitialized();
    return saveMealPlanItemToDB(date, mealSlot, dishId, servingsEaten, tuning);
};

/**
 * Tick planned meals off as eaten, or untick them (#245). Their ingredients'
 * stock follows: ticking takes out what the shopping list buys for each meal,
 * unticking puts it back (`stockAfterMeals`). Meals already in that state are
 * left alone, so their stock is not taken twice.
 * @param entryIds - Meal plan entry identifiers
 * @param consumed - True to tick off, false to untick
 * @returns False if the ticks or the stock could not be saved
 */
export const setMealsConsumed = async (entryIds: readonly string[], consumed: boolean): Promise<boolean> => {
    await ensureDbInitialized();
    const changed = await setMealsConsumedInDB(entryIds, consumed);
    if (changed === false) return false;
    if (changed.length === 0) return true;
    announceDayChange();

    const [dishes, ingredients] = await Promise.all([loadAllDishesFromDB(), loadAllIngredientsFromDB()]);
    const updates = stockAfterMeals(changed, dishes, ingredients, consumed);
    return updates.length === 0 || bulkUpdateIngredientStockInDB(updates);
};

/**
 * Set how many portions of its dish a planned meal entry represents.
 * @param entryId - Meal plan entry identifier
 * @param servingsEaten - Portions eaten; may be fractional
 * @returns True if updated successfully
 */
export const updateMealServings = async (entryId: string, servingsEaten: number): Promise<boolean> => {
    await ensureDbInitialized();
    return updateMealServingsInDB(entryId, servingsEaten);
};

/**
 * Set the grams per portion in which a planned dish differs from its dish
 * (ADR 0019), or clear them so it is the plain dish again.
 * @param entryId - Meal plan entry identifier
 * @param tuning - Ingredient id → grams in one portion, or null to clear
 * @returns True if updated successfully
 */
export const setMealTuning = async (entryId: string, tuning: MealTuning | null): Promise<boolean> => {
    await ensureDbInitialized();
    return setMealTuningInDB(entryId, tuning);
};

/**
 * Mark a planned meal as cooked on its own day, or take it from the meal prep
 * of the day before again (ADR 0023).
 * @param entryId - Meal plan entry identifier
 * @param freshlyCooked - True when it is cooked fresh that day
 * @returns True if updated successfully
 */
export const setMealFreshlyCooked = async (entryId: string, freshlyCooked: boolean): Promise<boolean> => {
    await ensureDbInitialized();
    return setMealFreshlyCookedInDB(entryId, freshlyCooked);
};

/**
 * Plan a one-off meal, one without a dish (ADR 0019).
 * @param date - Date in 'YYYY-MM-DD' format
 * @param mealSlot - Meal slot identifier
 * @param meal - Its name and the nutrition of one portion
 * @param [servingsEaten] - Portions this entry represents
 * @returns True if saved successfully
 */
export const saveOneOffMeal = async (
    date: ISODate,
    mealSlot: MealSlot,
    meal: OneOffMeal,
    servingsEaten = 1,
): Promise<boolean> => {
    await ensureDbInitialized();
    return saveOneOffMealToDB(date, mealSlot, meal, servingsEaten);
};

/**
 * Get a day's planned and actually-eaten nutrition totals.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns Object with date, entries, planned and consumed totals
 */
export const getDayNutrition = async (date: ISODate): Promise<DayNutrition> => {
    await ensureDbInitialized();
    return getDayNutritionFromDB(date);
};

/**
 * Get the meal plan for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns Meal plan for the date
 */
export const getMealPlanForDate = async (date: ISODate): Promise<DayMealPlan> => {
    await ensureDbInitialized();
    return getMealPlanForDateFromDB(date);
};

/**
 * Get the meal plan for a week range.
 * @param startDate - Week start date in 'YYYY-MM-DD' format
 * @param endDate - Week end date in 'YYYY-MM-DD' format
 * @returns Meal plans for the week
 */
export const getMealPlanForWeek = async (startDate: ISODate, endDate: ISODate): Promise<WeekMealPlan> => {
    await ensureDbInitialized();
    return getMealPlanForWeekFromDB(startDate, endDate);
};

/**
 * Delete a meal plan item.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param mealSlot - Meal slot identifier
 * @param entryId - The entry to delete; without it, every entry in the slot is deleted
 * @returns True if deleted successfully
 */
export const deleteMealPlanItem = async (
    date: ISODate,
    mealSlot: MealSlot,
    entryId: string | null = null,
): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteMealPlanItemFromDB(date, mealSlot, entryId);
};

/**
 * Get raw meal plan data for a date range.
 * @param startDate - Range start date in 'YYYY-MM-DD' format
 * @param endDate - Range end date in 'YYYY-MM-DD' format
 * @returns Every planned dish in the range with its tuning, one per entry; one-off meals are left out
 */
export const getRawMealPlansForRange = async (startDate: ISODate, endDate: ISODate): Promise<PlannedDishUse[]> => {
    await ensureDbInitialized();
    return getRawMealPlansForRangeFromDB(startDate, endDate);
};

/**
 * Bulk update ingredient stock levels.
 * @param updates - New stock levels as {id, gramsInStock}
 * @returns Update result
 */
export const bulkUpdateIngredientStock = async (updates: StockUpdate[]): Promise<boolean> => {
    await ensureDbInitialized();
    return bulkUpdateIngredientStockInDB(updates);
};

/**
 * Records what every eaten meal without a record is worth now, so a later
 * change of its dish leaves it alone (ADR 0055). Meals ticked off since then
 * have their record already; this is for older ones.
 * @returns True if done, false on error
 */
export const keepEatenMeals = async (): Promise<boolean> => {
    await ensureDbInitialized();
    return keepEatenMealsInDB();
};
