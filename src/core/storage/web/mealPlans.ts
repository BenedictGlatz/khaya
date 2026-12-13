import AsyncStorage from '@react-native-async-storage/async-storage';
import { mealEntryNutrition, normalizeServings } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS, slotItems } from './keys';
import type { StoredMealPlanEntry, StoredMealPlans } from './keys';
import type {
    DayMealPlan, Dish, ISODate, MealPlanEntry, MealSlot, WeekMealPlan, WeekMealPlanEntry,
} from '../types';

const logger = createLogger('WebDB:mealPlans');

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
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const plans: StoredMealPlans = json ? JSON.parse(json) : {};
        const day = (plans[date] ??= {});

        // Support multiple dishes per slot - store as array of entry objects
        const stored = day[mealSlot] ?? [];

        // Migrate from old format if needed
        const entries: Array<StoredMealPlanEntry | number> = Array.isArray(stored)
            ? stored
            : [{ entryId: Date.now().toString(), dishId: typeof stored === 'object' ? stored.dishId : stored }];

        // Add new entry with unique entryId
        const newEntry: StoredMealPlanEntry = {
            entryId: Date.now().toString() + '_' + Math.random().toString(36).slice(2, 11),
            dishId: dishId,
            servingsEaten: normalizeServings(servingsEaten),
            consumedAt: null,
        };
        entries.push(newEntry);
        day[mealSlot] = entries;

        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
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
        const plansJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);

        const plans: StoredMealPlans = plansJson ? JSON.parse(plansJson) : {};
        const dishes: Dish[] = dishesJson ? JSON.parse(dishesJson) : [];

        const dayPlan = plans[date] || {};
        const result: DayMealPlan = {};

        for (const [slot, entries] of Object.entries(dayPlan)) {
            // Handle both old format (single id or array of ids) and new format (array of entry objects)
            const entriesArray = slotItems(entries);

            result[slot] = entriesArray.map((entry, index): MealPlanEntry | null => {
                // Handle old format: just a dishId number/string
                const dishId = typeof entry === 'object' ? entry.dishId : entry;
                const entryId = typeof entry === 'object' ? entry.entryId : `legacy_${index}`;

                // Entries written before the portions column default to one.
                const servingsEaten = typeof entry === 'object'
                    ? normalizeServings(entry.servingsEaten) : 1;
                const consumedAt = typeof entry === 'object' ? (entry.consumedAt || null) : null;

                const dish = dishes.find(d => d.id === dishId);
                if (dish) {
                    return {
                        entryId: entryId,
                        dishId: dish.id,
                        dishName: dish.name,
                        ...mealEntryNutrition(dish, servingsEaten),
                        servings: dish.servings,
                        servingsEaten,
                        consumedAt,
                    };
                }
                return null;
            }).filter((entry): entry is MealPlanEntry => entry !== null);
        }
        return result;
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
        const plansJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);

        const plans: StoredMealPlans = plansJson ? JSON.parse(plansJson) : {};
        const dishes: Dish[] = dishesJson ? JSON.parse(dishesJson) : [];
        const weekPlan: WeekMealPlan = {};

        for (const [date, dayPlan] of Object.entries(plans)) {
            if (date >= startDate && date <= endDate) {
                const day: Record<MealSlot, WeekMealPlanEntry[]> = {};
                weekPlan[date] = day;
                for (const [slot, entries] of Object.entries(dayPlan)) {
                    const entriesArray = slotItems(entries);

                    day[slot] = entriesArray.map((entry, index): WeekMealPlanEntry | null => {
                        const dishId = typeof entry === 'object' ? entry.dishId : entry;
                        const entryId = typeof entry === 'object' ? entry.entryId : `legacy_${index}`;

                        const servingsEaten = typeof entry === 'object'
                            ? normalizeServings(entry.servingsEaten) : 1;

                        const dish = dishes.find(d => d.id === dishId);
                        if (dish) {
                            return {
                                entryId: entryId,
                                dishId: dish.id,
                                dishName: dish.name,
                                servingsEaten,
                                consumedAt: typeof entry === 'object' ? (entry.consumedAt || null) : null,
                                ...mealEntryNutrition(dish, servingsEaten),
                            };
                        }
                        return null;
                    }).filter((entry): entry is WeekMealPlanEntry => entry !== null);
                }
            }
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
 * @param [entryId] - Specific entry ID to delete; if null, deletes entire slot
 * @returns True if deleted successfully, false on error
 */
export const deleteMealPlanItemFromDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    entryId: string | null = null,
): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        if (!json) return true;

        const plans = JSON.parse(json) as StoredMealPlans;
        const day = plans[date];
        const stored = day?.[mealSlot];
        if (day && stored !== undefined) {
            if (entryId !== null) {
                // Remove specific entry by entryId
                const remaining = slotItems(stored).filter(entry => {
                    const eId = typeof entry === 'object' ? entry.entryId : null;
                    return eId !== entryId;
                });

                // If array is empty, remove the slot entirely
                if (remaining.length === 0) {
                    delete day[mealSlot];
                } else {
                    day[mealSlot] = remaining;
                }
            } else {
                // Remove entire slot (backward compatibility)
                delete day[mealSlot];
            }
        }

        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
        return true;
    } catch (error) {
        logger.error('Error deleting meal plan item:', error);
        return false;
    }
};
