import AsyncStorage from '@react-native-async-storage/async-storage';
import { mealEntryNutrition, normalizeServings } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:mealPlans');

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
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const plans = json ? JSON.parse(json) : {};

        if (!plans[date]) plans[date] = {};

        // Support multiple dishes per slot - store as array of entry objects
        if (!plans[date][mealSlot]) {
            plans[date][mealSlot] = [];
        }

        // Migrate from old format if needed
        if (!Array.isArray(plans[date][mealSlot])) {
            const oldId = plans[date][mealSlot];
            plans[date][mealSlot] = [{ entryId: Date.now().toString(), dishId: oldId }];
        }

        // Add new entry with unique entryId
        const newEntry = {
            entryId: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
            dishId: dishId,
            servingsEaten: normalizeServings(servingsEaten),
            consumedAt: null,
        };
        plans[date][mealSlot].push(newEntry);

        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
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
        const plansJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);

        const plans = plansJson ? JSON.parse(plansJson) : {};
        const dishes = dishesJson ? JSON.parse(dishesJson) : [];

        const dayPlan = plans[date] || {};
        const result = {};

        for (const [slot, entries] of Object.entries(dayPlan)) {
            // Handle both old format (single id or array of ids) and new format (array of entry objects)
            const entriesArray = Array.isArray(entries) ? entries : [entries];

            result[slot] = entriesArray.map((entry, index) => {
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
            }).filter(Boolean);
        }
        return result;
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
        const plansJson = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);

        const plans = plansJson ? JSON.parse(plansJson) : {};
        const dishes = dishesJson ? JSON.parse(dishesJson) : [];
        const weekPlan = {};

        for (const [date, dayPlan] of Object.entries(plans)) {
            if (date >= startDate && date <= endDate) {
                weekPlan[date] = {};
                for (const [slot, entries] of Object.entries(dayPlan)) {
                    const entriesArray = Array.isArray(entries) ? entries : [entries];

                    weekPlan[date][slot] = entriesArray.map((entry, index) => {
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
                    }).filter(Boolean);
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
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {string} mealSlot - The meal slot identifier
 * @param {string|null} [entryId] - Specific entry ID to delete; if null, deletes entire slot
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteMealPlanItemFromDB = async (date, mealSlot, entryId = null) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        if (!json) return true;

        const plans = JSON.parse(json);
        if (plans[date] && plans[date][mealSlot]) {
            if (entryId !== null) {
                // Remove specific entry by entryId
                const entriesArray = Array.isArray(plans[date][mealSlot])
                    ? plans[date][mealSlot]
                    : [plans[date][mealSlot]];

                plans[date][mealSlot] = entriesArray.filter(entry => {
                    const eId = typeof entry === 'object' ? entry.entryId : null;
                    return eId !== entryId;
                });

                // If array is empty, remove the slot entirely
                if (plans[date][mealSlot].length === 0) {
                    delete plans[date][mealSlot];
                }
            } else {
                // Remove entire slot (backward compatibility)
                delete plans[date][mealSlot];
            }
        }

        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
        return true;
    } catch (error) {
        logger.error('Error deleting meal plan item:', error);
        return false;
    }
};
