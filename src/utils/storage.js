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
import { createLogger } from './logger';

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

// Save user profile data
export const saveUserProfile = async (profileData) => {
    await ensureDbInitialized();
    return saveUserProfileToDB(profileData);
};

// Load user profile data
export const loadUserProfile = async () => {
    await ensureDbInitialized();
    return loadUserProfileFromDB();
};

// ==================== WEIGHT HISTORY ====================

// Save a weight entry for a specific date (format: 'YYYY-MM-DD')
export const saveWeightEntry = async (date, weight) => {
    await ensureDbInitialized();
    return saveWeightEntryToDB(date, weight);
};

// Load all weight history entries
export const loadWeightHistory = async () => {
    await ensureDbInitialized();
    return loadWeightHistoryFromDB();
};

// Get the latest weight entry
export const getLatestWeight = async () => {
    await ensureDbInitialized();
    return getLatestWeightFromDB();
};

// Get weight history for a date range (optimized for large datasets)
export const getWeightRange = async (startDate, endDate) => {
    await ensureDbInitialized();
    return getWeightHistoryRange(startDate, endDate);
};

// Get monthly weight averages for year view
export const getMonthlyAverages = async () => {
    await ensureDbInitialized();
    return getMonthlyWeightAverages();
};

// ==================== DAILY DATA ====================

// Save daily tracking data
export const saveDailyData = async (date, data) => {
    await ensureDbInitialized();
    return saveDailyDataToDB(date, data);
};

// Load all daily data
export const loadAllDailyData = async () => {
    await ensureDbInitialized();
    return loadAllDailyDataFromDB();
};

// ==================== UTILITY ====================

// Clear all data (for testing/reset)
export const clearAllData = async () => {
    await ensureDbInitialized();
    return clearAllDataFromDB();
};

// Get database statistics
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

export const loadSectionNames = async () => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB(SECTION_NAMES_SETTING_KEY);
        return stored || { ...DEFAULT_SECTION_NAMES };
    } catch {
        return { ...DEFAULT_SECTION_NAMES };
    }
};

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

// Save custom tab order
export const saveTabOrder = async (tabOrder) => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(TAB_ORDER_SETTING_KEY, tabOrder);
    } catch (error) {
        logger.error('Error saving tab order:', error);
        return false;
    }
};

// Load custom tab order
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

export const saveIngredient = async (ingredient) => {
    await ensureDbInitialized();
    return saveIngredientToDB(ingredient);
};

export const loadAllIngredients = async () => {
    await ensureDbInitialized();
    return loadAllIngredientsFromDB();
};

export const getIngredientById = async (id) => {
    await ensureDbInitialized();
    return getIngredientByIdFromDB(id);
};

export const updateIngredient = async (id, ingredient) => {
    await ensureDbInitialized();
    return updateIngredientInDB(id, ingredient);
};

export const deleteIngredient = async (id) => {
    await ensureDbInitialized();
    return deleteIngredientFromDB(id);
};

// ==================== DISHES ====================

export const saveDish = async (dish) => {
    await ensureDbInitialized();
    return saveDishToDB(dish);
};

export const loadAllDishes = async () => {
    await ensureDbInitialized();
    return loadAllDishesFromDB();
};

export const getDishById = async (id) => {
    await ensureDbInitialized();
    return getDishByIdFromDB(id);
};

export const updateDish = async (id, dish) => {
    await ensureDbInitialized();
    return updateDishInDB(id, dish);
};

export const deleteDish = async (id) => {
    await ensureDbInitialized();
    return deleteDishFromDB(id);
};

// ==================== MEAL PLANS ====================

export const saveMealPlanItem = async (date, mealSlot, dishId) => {
    await ensureDbInitialized();
    return saveMealPlanItemToDB(date, mealSlot, dishId);
};

export const getMealPlanForDate = async (date) => {
    await ensureDbInitialized();
    return getMealPlanForDateFromDB(date);
};

export const getMealPlanForWeek = async (startDate, endDate) => {
    await ensureDbInitialized();
    return getMealPlanForWeekFromDB(startDate, endDate);
};

export const deleteMealPlanItem = async (date, mealSlot, dishId = null) => {
    await ensureDbInitialized();
    return deleteMealPlanItemFromDB(date, mealSlot, dishId);
};

export const getRawMealPlansForRange = async (startDate, endDate) => {
    await ensureDbInitialized();
    return getRawMealPlansForRangeFromDB(startDate, endDate);
};

export const bulkUpdateIngredientStock = async (updates) => {
    await ensureDbInitialized();
    return bulkUpdateIngredientStockInDB(updates);
};

// ==================== WEEK PRESETS ====================

export const saveWeekPreset = async (preset) => {
    await ensureDbInitialized();
    return saveWeekPresetToDB(preset);
};

export const loadAllWeekPresets = async () => {
    await ensureDbInitialized();
    return loadAllWeekPresetsFromDB();
};

export const deleteWeekPreset = async (id) => {
    await ensureDbInitialized();
    return deleteWeekPresetFromDB(id);
};

export const getWeekMealData = async (dates) => {
    await ensureDbInitialized();
    return getWeekMealDataFromDB(dates);
};

// ==================== DYNAMIC SLOTS ====================

export const saveDynamicSlots = async (date, slots) => {
    await ensureDbInitialized();
    return saveDynamicSlotsToDB(date, slots);
};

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
