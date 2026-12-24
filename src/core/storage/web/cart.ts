import AsyncStorage from '@react-native-async-storage/async-storage';
import { eatenRecordAfter, isTuned, normalizeServings, sumNutrition, toPlannedDishPortions } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS, slotItems } from './keys';
import type { StoredMealPlanEntry, StoredMealPlans } from './keys';
import { getMealPlanForDateFromDB, loadPlansWithDishes } from './mealPlans';
import type {
    ConsumedChangeResult, DayNutrition, DayNutritionEntry, Dish, ISODate, Ingredient, MealSlot, MealTuning, PlannedDishUse,
    StockUpdate,
} from '../types';

const logger = createLogger('WebDB:cart');

// ==================== SHOPPING CART HELPERS ====================

/**
 * The dishes planned in a date range, with their tuning, for the shopping list.
 * One-off meals have no dish and are left out.
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns One item per planned dish; a dish planned twice appears twice
 */
export const getRawMealPlansForRangeFromDB = async (startDate: ISODate, endDate: ISODate): Promise<PlannedDishUse[]> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        if (!json) return [];

        const plans = JSON.parse(json) as StoredMealPlans;
        const planned: PlannedDishUse[] = [];

        for (const [date, dayPlan] of Object.entries(plans)) {
            if (date < startDate || date > endDate) continue;
            for (const entries of Object.values(dayPlan)) {
                for (const entry of slotItems(entries)) {
                    if (typeof entry === 'number') {
                        planned.push({ dishId: entry });
                    } else if (typeof entry.dishId === 'number' && !entry.oneOff) {
                        planned.push(toPlannedDishPortions(entry.dishId, entry.servingsEaten, entry.tuning));
                    }
                }
            }
        }
        return planned;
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

// Gives an entry the record of what it was when eaten, or takes it off (ADR 0055).
const setEatenRecord = (entry: StoredMealPlanEntry, dishes: readonly Dish[], ingredients: readonly Ingredient[]): void => {
    if (entry.oneOff) return;
    const dish = dishes.find(candidate => candidate.id === entry.dishId);
    const eaten = eatenRecordAfter(Boolean(entry.consumedAt), entry.eaten, dish, entry.tuning, ingredients);
    if (eaten) entry.eaten = eaten;
    else delete entry.eaten;
};

/**
 * Ticks planned meals off as eaten, or unticks them, in one save. Entries
 * already in that state stay as they are. A meal ticked off keeps what its dish
 * is worth now (ADR 0055).
 * @param entryIds - The stored entry identifiers
 * @param consumed - True to tick off, false to untick
 * @returns The dishes of the entries whose tick changed (one-off meals left out), false on error
 */
export const setMealsConsumedInDB = async (entryIds: readonly string[], consumed: boolean): Promise<ConsumedChangeResult> => {
    try {
        const wanted = new Set(entryIds);
        const consumedAt = consumed ? new Date().toISOString() : null;
        const changed: PlannedDishUse[] = [];
        const { dishes, ingredients } = await loadPlansWithDishes();
        await updateMealPlanEntry((entry) => {
            if (!wanted.has(entry.entryId) || Boolean(entry.consumedAt) === consumed) return false;
            entry.consumedAt = consumedAt;
            setEatenRecord(entry, dishes, ingredients);
            if (typeof entry.dishId === 'number' && !entry.oneOff) {
                changed.push(toPlannedDishPortions(entry.dishId, entry.servingsEaten, entry.tuning));
            }
            return true;
        });
        return changed;
    } catch (error) {
        logger.error('Error setting meals consumed:', error);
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
 * Sets the grams per portion in which a planned dish differs from its dish,
 * or clears them so it is the dish again.
 * @param entryId - The stored entry identifier
 * @param tuning - Ingredient id → grams per portion, or null to clear
 * @returns True if updated successfully, false on error
 */
export const setMealTuningInDB = async (entryId: string, tuning: MealTuning | null): Promise<boolean> => {
    try {
        const { dishes, ingredients } = await loadPlansWithDishes();
        return await updateMealPlanEntry((entry) => {
            if (entry.entryId !== entryId) return false;
            if (isTuned(tuning)) entry.tuning = tuning;
            else delete entry.tuning;
            // An eaten meal is recorded afresh, with the new amounts.
            setEatenRecord(entry, dishes, ingredients);
            return true;
        });
    } catch (error) {
        logger.error('Error setting meal tuning:', error);
        return false;
    }
};

/**
 * Records what eaten meals are worth now if they have no record yet: those
 * ticked off before there was one (ADR 0055). Nothing is written when all have one.
 * @returns True if done, false on error
 */
export const keepEatenMealsInDB = async (): Promise<boolean> => {
    try {
        const { dishes, ingredients } = await loadPlansWithDishes();
        await updateMealPlanEntry((entry) => {
            if (!entry.consumedAt || entry.eaten || entry.oneOff) return false;
            setEatenRecord(entry, dishes, ingredients);
            // Still none when the dish is gone: nothing to keep.
            return entry.eaten !== undefined;
        });
        return true;
    } catch (error) {
        logger.error('Error keeping eaten meals:', error);
        return false;
    }
};

/**
 * Marks a planned meal as cooked on its own day, or takes it from the day
 * before's meal prep again (ADR 0023).
 * @param entryId - The stored entry identifier
 * @param freshlyCooked - True when it is cooked fresh that day
 * @returns True if updated successfully, false on error
 */
export const setMealFreshlyCookedInDB = async (entryId: string, freshlyCooked: boolean): Promise<boolean> => {
    try {
        return await updateMealPlanEntry((entry) => {
            if (entry.entryId !== entryId) return false;
            if (freshlyCooked) entry.freshlyCooked = true;
            else delete entry.freshlyCooked;
            return true;
        });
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
