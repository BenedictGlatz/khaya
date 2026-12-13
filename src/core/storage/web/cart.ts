import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeServings, sumNutrition } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS, slotItems } from './keys';
import type { StoredMealPlanEntry, StoredMealPlans } from './keys';
import { getMealPlanForDateFromDB } from './mealPlans';
import type {
    DayNutrition, DayNutritionEntry, ISODate, Ingredient, MealSlot, StockUpdate, ToggleConsumedResult,
} from '../types';

const logger = createLogger('WebDB:cart');

// ==================== SHOPPING CART HELPERS ====================

/**
 * Get raw meal plan dish IDs for a date range (no dish join).
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns Array of dish ID values
 */
export const getRawMealPlansForRangeFromDB = async (startDate: ISODate, endDate: ISODate): Promise<number[]> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        if (!json) return [];

        const plans = JSON.parse(json) as StoredMealPlans;
        const dishIds: number[] = [];

        for (const [date, dayPlan] of Object.entries(plans)) {
            if (date >= startDate && date <= endDate) {
                for (const entries of Object.values(dayPlan)) {
                    for (const entry of slotItems(entries)) {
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
 * @param updates - Array of ingredient stock updates
 * @returns True if all updates succeeded, false on error
 */
export const bulkUpdateIngredientStockInDB = async (updates: StockUpdate[]): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return false;

        const ingredients = JSON.parse(json) as Ingredient[];
        for (const { id, gramsInStock } of updates) {
            const ingredient = ingredients.find(i => i.id === id);
            if (ingredient) {
                ingredient.gramsInStock = gramsInStock;
                ingredient.updatedAt = new Date().toISOString();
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
 * @param visit - Receives (entry, date, slot); return true to keep changes
 * @returns True if a matching entry was found and persisted
 */
const updateMealPlanEntry = async (
    visit: (entry: StoredMealPlanEntry, date: ISODate, slot: MealSlot) => boolean,
): Promise<boolean> => {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
    const plans: StoredMealPlans = json ? JSON.parse(json) : {};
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
 * @param entryId - The stored entry identifier
 * @returns New consumedAt timestamp, null if cleared, false on error
 */
export const toggleMealConsumedInDB = async (entryId: string): Promise<ToggleConsumedResult> => {
    try {
        let result: ToggleConsumedResult = false;
        const matched = await updateMealPlanEntry((entry) => {
            if (entry.entryId !== entryId) return false;
            // Toggle: an entry that carries a timestamp goes back to merely planned.
            const next = entry.consumedAt ? null : new Date().toISOString();
            entry.consumedAt = next;
            result = next;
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
 * @param entryId - The stored entry identifier
 * @param servingsEaten - Portions eaten; may be fractional
 * @returns True if updated successfully, false on error
 */
export const updateMealServingsInDB = async (entryId: string, servingsEaten: number): Promise<boolean> => {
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
 * @param date - The date string (YYYY-MM-DD)
 * @returns Planned and consumed totals plus the day's entries
 */
export const getDayNutritionFromDB = async (date: ISODate): Promise<DayNutrition> => {
    try {
        const dayPlan = await getMealPlanForDateFromDB(date);
        const entries: DayNutritionEntry[] = [];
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
