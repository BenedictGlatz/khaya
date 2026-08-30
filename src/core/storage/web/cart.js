import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeServings, sumNutrition } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';
import { getMealPlanForDateFromDB } from './mealPlans';

const logger = createLogger('WebDB:cart');

// ==================== SHOPPING CART HELPERS ====================

/**
 * Get raw meal plan dish IDs for a date range (no dish join).
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<Array<number>>} Array of dish ID values
 */
export const getRawMealPlansForRangeFromDB = async (startDate, endDate) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        if (!json) return [];

        const plans = JSON.parse(json);
        const dishIds = [];

        for (const [date, dayPlan] of Object.entries(plans)) {
            if (date >= startDate && date <= endDate) {
                for (const entries of Object.values(dayPlan)) {
                    const entriesArray = Array.isArray(entries) ? entries : [entries];
                    for (const entry of entriesArray) {
                        const dishId = typeof entry === 'object' ? entry.dishId : entry;
                        if (dishId != null) dishIds.push(dishId);
                    }
                }
            }
        }
        return dishIds;
    } catch (error) {
        logger.error('Error getting raw meal plans for range:', error);
        return [];
    }
};

/**
 * Bulk-updates gramsInStock for multiple ingredients.
 * @param {Array<{id: number, gramsInStock: number}>} updates - Array of ingredient stock updates
 * @returns {Promise<boolean>} True if all updates succeeded, false on error
 */
export const bulkUpdateIngredientStockInDB = async (updates) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return false;

        const ingredients = JSON.parse(json);
        for (const { id, gramsInStock } of updates) {
            const idx = ingredients.findIndex(i => i.id === id);
            if (idx !== -1) {
                ingredients[idx].gramsInStock = gramsInStock;
                ingredients[idx].updatedAt = new Date().toISOString();
            }
        }

        await AsyncStorage.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(ingredients));
        return true;
    } catch (error) {
        logger.error('Error bulk updating stock:', error);
        return false;
    }
};

/**
 * Walks every stored meal-plan entry, applying a visitor that may mutate it.
 * @param {Function} visit - Receives (entry, date, slot); return true to keep changes
 * @returns {Promise<boolean>} True if a matching entry was found and persisted
 */
const updateMealPlanEntry = async (visit) => {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
    const plans = json ? JSON.parse(json) : {};
    let matched = false;

    for (const [date, dayPlan] of Object.entries(plans)) {
        for (const [slot, entries] of Object.entries(dayPlan)) {
            if (!Array.isArray(entries)) continue;
            for (const entry of entries) {
                if (typeof entry === 'object' && visit(entry, date, slot)) matched = true;
            }
        }
    }
    if (matched) await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
    return matched;
};

/**
 * Marks a planned meal entry as eaten, or clears the mark if it was already set.
 * @param {string} entryId - The stored entry identifier
 * @returns {Promise<string|null|false>} New consumedAt timestamp, null if cleared, false on error
 */
export const toggleMealConsumedInDB = async (entryId) => {
    try {
        let result = false;
        const matched = await updateMealPlanEntry((entry) => {
            if (entry.entryId !== entryId) return false;
            // Toggle: an entry that carries a timestamp goes back to merely planned.
            entry.consumedAt = entry.consumedAt ? null : new Date().toISOString();
            result = entry.consumedAt;
            return true;
        });
        return matched ? result : false;
    } catch (error) {
        logger.error('Error toggling meal consumption:', error);
        return false;
    }
};

/**
 * Sets how many portions of its dish a planned meal entry represents.
 * @param {string} entryId - The stored entry identifier
 * @param {number} servingsEaten - Portions eaten; may be fractional
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateMealServingsInDB = async (entryId, servingsEaten) => {
    try {
        return await updateMealPlanEntry((entry) => {
            if (entry.entryId !== entryId) return false;
            entry.servingsEaten = normalizeServings(servingsEaten);
            return true;
        });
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
        const dayPlan = await getMealPlanForDateFromDB(date);
        const entries = [];
        for (const [mealSlot, slotEntries] of Object.entries(dayPlan)) {
            for (const entry of slotEntries) entries.push({ ...entry, mealSlot });
        }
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
