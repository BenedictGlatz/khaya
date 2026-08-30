/**
 * Storage module - Wrapper for SQLite database operations
 *
 * This module provides a compatibility layer that maintains the same API
 * as the original AsyncStorage-based implementation, but uses SQLite
 * under the hood for better performance with large datasets.
 */

import {
    initDatabase,
    saveUserProfileToDB,
    loadUserProfileFromDB,
    saveWeightEntryToDB,
    loadWeightHistoryFromDB,
    getLatestWeightFromDB,
    saveDailyDataToDB,
    loadAllDailyDataFromDB,
    clearAllDataFromDB,
    getWeightHistoryRange,
    getMonthlyWeightAverages,
    getDatabaseStats,
    saveIngredientToDB,
    loadAllIngredientsFromDB,
    getIngredientByIdFromDB,
    updateIngredientInDB,
    deleteIngredientFromDB,
    saveDishToDB,
    loadAllDishesFromDB,
    getDishByIdFromDB,
    updateDishInDB,
    deleteDishFromDB,
    saveMealPlanItemToDB,
    toggleMealConsumedInDB,
    updateMealServingsInDB,
    getDayNutritionFromDB,
    getMealPlanForDateFromDB,
    getMealPlanForWeekFromDB,
    deleteMealPlanItemFromDB,
    getRawMealPlansForRangeFromDB,
    bulkUpdateIngredientStockInDB,
    saveWeekPresetToDB,
    loadAllWeekPresetsFromDB,
    deleteWeekPresetFromDB,
    getWeekMealDataFromDB,
    saveDynamicSlotsToDB,
    loadDynamicSlotsFromDB,
    saveAppSettingToDB,
    loadAppSettingFromDB,
} from './database';
import { createLogger } from '@core/logger';

const logger = createLogger('Storage');

// Initialize database on module load
let dbInitialized = false;
const ensureDbInitialized = async () => {
    if (!dbInitialized) {
        await initDatabase();
        dbInitialized = true;
    }
};

// ==================== USER PROFILE ====================

/**
 * Save user profile data to the database.
 * @param {object} profileData - User profile data to persist
 * @returns {Promise<*>} Save result
 */
export const saveUserProfile = async (profileData) => {
    await ensureDbInitialized();
    return saveUserProfileToDB(profileData);
};

/**
 * Load user profile data from the database.
 * @returns {Promise<object|null>} User profile data or null
 */
export const loadUserProfile = async () => {
    await ensureDbInitialized();
    return loadUserProfileFromDB();
};

// ==================== WEIGHT HISTORY ====================

/**
 * Save a weight entry for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {number} weight - Weight value in kg
 * @returns {Promise<*>} Save result
 */
export const saveWeightEntry = async (date, weight) => {
    await ensureDbInitialized();
    return saveWeightEntryToDB(date, weight);
};

/**
 * Load all weight history entries from the database.
 * @returns {Promise<object>} Weight history keyed by date
 */
export const loadWeightHistory = async () => {
    await ensureDbInitialized();
    return loadWeightHistoryFromDB();
};

/**
 * Get the latest weight entry from the database.
 * @returns {Promise<number|null>} Latest weight value or null
 */
export const getLatestWeight = async () => {
    await ensureDbInitialized();
    return getLatestWeightFromDB();
};

/**
 * Get weight history for a specific date range.
 * @param {string} startDate - Start date in 'YYYY-MM-DD' format
 * @param {string} endDate - End date in 'YYYY-MM-DD' format
 * @returns {Promise<object>} Weight entries within the range
 */
export const getWeightRange = async (startDate, endDate) => {
    await ensureDbInitialized();
    return getWeightHistoryRange(startDate, endDate);
};

/**
 * Get monthly weight averages for year view.
 * @returns {Promise<Array>} Monthly averages
 */
export const getMonthlyAverages = async () => {
    await ensureDbInitialized();
    return getMonthlyWeightAverages();
};

// ==================== DAILY DATA ====================

/**
 * Save daily tracking data for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {object} data - Daily tracking data
 * @returns {Promise<*>} Save result
 */
export const saveDailyData = async (date, data) => {
    await ensureDbInitialized();
    return saveDailyDataToDB(date, data);
};

/**
 * Load all daily tracking data from the database.
 * @returns {Promise<object>} All daily data keyed by date
 */
export const loadAllDailyData = async () => {
    await ensureDbInitialized();
    return loadAllDailyDataFromDB();
};

// ==================== UTILITY ====================

/**
 * Clear all data from the database (for testing/reset).
 * @returns {Promise<*>} Clear result
 */
export const clearAllData = async () => {
    await ensureDbInitialized();
    return clearAllDataFromDB();
};

/**
 * Get database statistics.
 * @returns {Promise<object>} Database statistics
 */
export const getStats = async () => {
    await ensureDbInitialized();
    return getDatabaseStats();
};

// ==================== TAB ORDER ====================

const TAB_ORDER_SETTING_KEY = 'tab_order';

// ==================== SECTION NAMES ====================

const SECTION_NAMES_SETTING_KEY = 'section_names';

// Default labels — only 5 to start with; users can add more
const DEFAULT_SECTION_NAMES = {
    '1': 'Section 1', '2': 'Section 2', '3': 'Section 3',
    '4': 'Section 4', '5': 'Section 5',
};

/**
 * Load section names from the database with defaults.
 * @returns {Promise<object>} Section name map keyed by section number
 */
export const loadSectionNames = async () => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB(SECTION_NAMES_SETTING_KEY);
        return stored || { ...DEFAULT_SECTION_NAMES };
    } catch {
        return { ...DEFAULT_SECTION_NAMES };
    }
};

/**
 * Save section names to the database.
 * @param {object} names - Section name map keyed by section number
 * @returns {Promise<boolean>} Success status
 */
export const saveSectionNames = async (names) => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(SECTION_NAMES_SETTING_KEY, names);
    } catch {
        return false;
    }
};

/**
 * Delete a section by key, renumber remaining sections continuously,
 * and update all ingredient storeSection references accordingly.
 * Ingredients in the deleted section → null (no section).
 * Ingredients in higher sections → decremented by 1.
 * @param {string} deletedKey - The section key to delete
 * @returns {Promise<boolean>} Whether the operation succeeded
 */
export const deleteSection = async (deletedKey) => {
    try {
        const names = await loadSectionNames();
        const sortedKeys = Object.keys(names).sort((a, b) => Number(a) - Number(b));

        // Build new names map, skipping the deleted key and renumbering
        const newNames = {};
        let newIndex = 1;
        for (const key of sortedKeys) {
            if (key === deletedKey) continue;
            newNames[String(newIndex)] = names[key];
            newIndex++;
        }
        await saveSectionNames(newNames);

        // Update all ingredients: null out deleted section, renumber higher ones
        await ensureDbInitialized();
        const allIngredients = await loadAllIngredientsFromDB();
        const deletedNum = Number(deletedKey);

        for (const ing of allIngredients) {
            const ingNum = Number(ing.storeSection);
            if (!ing.storeSection || isNaN(ingNum)) continue;

            if (ingNum === deletedNum) {
                // ingredient was in the deleted section → clear it
                await updateIngredientInDB(ing.id, { ...ing, storeSection: null });
            } else if (ingNum > deletedNum) {
                // ingredient was in a higher section → decrement
                await updateIngredientInDB(ing.id, { ...ing, storeSection: String(ingNum - 1) });
            }
        }

        return newNames;
    } catch (error) {
        logger.error('Error deleting section:', error);
        return null;
    }
};

/**
 * Save custom tab order to the database.
 * @param {Array} tabOrder - Array of tab identifiers in display order
 * @returns {Promise<boolean>} Success status
 */
export const saveTabOrder = async (tabOrder) => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(TAB_ORDER_SETTING_KEY, tabOrder);
    } catch (error) {
        logger.error('Error saving tab order:', error);
        return false;
    }
};

/**
 * Load custom tab order from the database.
 * @returns {Promise<Array|null>} Tab order array or null
 */
export const loadTabOrder = async () => {
    try {
        await ensureDbInitialized();
        return await loadAppSettingFromDB(TAB_ORDER_SETTING_KEY);
    } catch (error) {
        logger.error('Error loading tab order:', error);
        return null;
    }
};

// ==================== INGREDIENTS ====================

/**
 * Save a new ingredient to the database.
 * @param {object} ingredient - Ingredient data
 * @returns {Promise<*>} Save result with generated ID
 */
export const saveIngredient = async (ingredient) => {
    await ensureDbInitialized();
    return saveIngredientToDB(ingredient);
};

/**
 * Load all ingredients from the database.
 * @returns {Promise<Array>} Array of all ingredients
 */
export const loadAllIngredients = async () => {
    await ensureDbInitialized();
    return loadAllIngredientsFromDB();
};

/**
 * Get a single ingredient by ID.
 * @param {number} id - Ingredient ID
 * @returns {Promise<object|null>} Ingredient data or null
 */
export const getIngredientById = async (id) => {
    await ensureDbInitialized();
    return getIngredientByIdFromDB(id);
};

/**
 * Update an existing ingredient.
 * @param {number} id - Ingredient ID
 * @param {object} ingredient - Updated ingredient data
 * @returns {Promise<*>} Update result
 */
export const updateIngredient = async (id, ingredient) => {
    await ensureDbInitialized();
    return updateIngredientInDB(id, ingredient);
};

/**
 * Delete an ingredient by ID.
 * @param {number} id - Ingredient ID
 * @returns {Promise<*>} Delete result
 */
export const deleteIngredient = async (id) => {
    await ensureDbInitialized();
    return deleteIngredientFromDB(id);
};

// ==================== DISHES ====================

/**
 * Save a new dish to the database.
 * @param {object} dish - Dish data with ingredients
 * @returns {Promise<*>} Save result with generated ID
 */
export const saveDish = async (dish) => {
    await ensureDbInitialized();
    return saveDishToDB(dish);
};

/**
 * Load all dishes from the database.
 * @returns {Promise<Array>} Array of all dishes
 */
export const loadAllDishes = async () => {
    await ensureDbInitialized();
    return loadAllDishesFromDB();
};

/**
 * Get a single dish by ID.
 * @param {number} id - Dish ID
 * @returns {Promise<object|null>} Dish data or null
 */
export const getDishById = async (id) => {
    await ensureDbInitialized();
    return getDishByIdFromDB(id);
};

/**
 * Update an existing dish.
 * @param {number} id - Dish ID
 * @param {object} dish - Updated dish data
 * @returns {Promise<*>} Update result
 */
export const updateDish = async (id, dish) => {
    await ensureDbInitialized();
    return updateDishInDB(id, dish);
};

/**
 * Delete a dish by ID.
 * @param {number} id - Dish ID
 * @returns {Promise<*>} Delete result
 */
export const deleteDish = async (id) => {
    await ensureDbInitialized();
    return deleteDishFromDB(id);
};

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

// ==================== WEEK PRESETS ====================

/**
 * Save a week preset to the database.
 * @param {object} preset - Week preset data
 * @returns {Promise<*>} Save result
 */
export const saveWeekPreset = async (preset) => {
    await ensureDbInitialized();
    return saveWeekPresetToDB(preset);
};

/**
 * Load all week presets from the database.
 * @returns {Promise<Array>} Array of all week presets
 */
export const loadAllWeekPresets = async () => {
    await ensureDbInitialized();
    return loadAllWeekPresetsFromDB();
};

/**
 * Delete a week preset by ID.
 * @param {number} id - Preset ID
 * @returns {Promise<*>} Delete result
 */
export const deleteWeekPreset = async (id) => {
    await ensureDbInitialized();
    return deleteWeekPresetFromDB(id);
};

/**
 * Get meal data for a set of dates (used for week preset export).
 * @param {Array<string>} dates - Array of date strings in 'YYYY-MM-DD' format
 * @returns {Promise<object>} Meal data keyed by date
 */
export const getWeekMealData = async (dates) => {
    await ensureDbInitialized();
    return getWeekMealDataFromDB(dates);
};

// ==================== DYNAMIC SLOTS ====================

/**
 * Save dynamic meal slots for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @param {Array} slots - Array of dynamic slot configurations
 * @returns {Promise<*>} Save result
 */
export const saveDynamicSlots = async (date, slots) => {
    await ensureDbInitialized();
    return saveDynamicSlotsToDB(date, slots);
};

/**
 * Load dynamic meal slots for a specific date.
 * @param {string} date - Date in 'YYYY-MM-DD' format
 * @returns {Promise<Array>} Dynamic slot configurations
 */
export const loadDynamicSlots = async (date) => {
    await ensureDbInitialized();
    return loadDynamicSlotsFromDB(date);
};

export default {
    saveUserProfile,
    loadUserProfile,
    saveWeightEntry,
    loadWeightHistory,
    getLatestWeight,
    getWeightRange,
    getMonthlyAverages,
    saveDailyData,
    loadAllDailyData,
    clearAllData,
    getStats,
    saveTabOrder,
    loadTabOrder,
    saveIngredient,
    loadAllIngredients,
    getIngredientById,
    updateIngredient,
    deleteIngredient,
    saveDish,
    loadAllDishes,
    getDishById,
    updateDish,
    deleteDish,
    saveMealPlanItem,
    toggleMealConsumed,
    updateMealServings,
    getDayNutrition,
    getMealPlanForDate,
    getMealPlanForWeek,
    deleteMealPlanItem,
    getRawMealPlansForRange,
    bulkUpdateIngredientStock,
    saveWeekPreset,
    loadAllWeekPresets,
    deleteWeekPreset,
    getWeekMealData,
    saveDynamicSlots,
    loadDynamicSlots,
};
