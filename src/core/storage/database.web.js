/**
 * Database module for Web platform
 * Uses AsyncStorage as fallback since SQLite is not available on web
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeProfileSettings, mealEntryNutrition, normalizeServings, sumNutrition } from '@core/calculations';
import { createLogger } from '@core/logger';

const logger = createLogger('DatabaseWeb');

const STORAGE_KEYS = {
    USER_PROFILE: '@fit_fuel_user_profile',
    WEIGHT_HISTORY: '@fit_fuel_weight_history',
    DAILY_DATA: '@fit_fuel_daily_data',
    INGREDIENTS: '@fit_fuel_ingredients',
    DISHES: '@fit_fuel_dishes',
    MEAL_PLANS: '@fit_fuel_meal_plans',
    WEEK_PRESETS: '@fit_fuel_week_presets',
};

/**
 * Initializes the web database (no-op, uses AsyncStorage).
 * @returns {Promise<boolean>} Always true
 */
export const initDatabase = async () => {
    logger.info('Using AsyncStorage for web platform');
    return true;
};

// ==================== USER PROFILE ====================

/**
 * Saves or updates the user profile in AsyncStorage.
 * @param {object} profileData - The user profile data
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveUserProfileToDB = async (profileData) => {
    try {
        const normalizedProfile = {
            ...profileData,
            settings: normalizeProfileSettings(profileData?.settings),
        };
        await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(normalizedProfile));
        return true;
    } catch (error) {
        logger.error('Error saving profile:', error);
        return false;
    }
};

/**
 * Loads the user profile from AsyncStorage.
 * @returns {Promise<object|null>} The user profile object, or null if not found
 */
export const loadUserProfileFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
        if (!json) return null;
        const profile = JSON.parse(json);
        return {
            ...profile,
            settings: normalizeProfileSettings(profile?.settings),
        };
    } catch (error) {
        logger.error('Error loading profile:', error);
        return null;
    }
};

// ==================== WEIGHT HISTORY ====================

/**
 * Saves or replaces a weight entry for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {number} weight - The weight value
 * @param {string|null} [timestamp] - ISO timestamp; defaults to now
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveWeightEntryToDB = async (date, weight, timestamp = null) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        const history = json ? JSON.parse(json) : {};
        history[date] = { weight: parseFloat(weight), timestamp: timestamp || new Date().toISOString() };
        await AsyncStorage.setItem(STORAGE_KEYS.WEIGHT_HISTORY, JSON.stringify(history));
        return true;
    } catch (error) {
        logger.error('Error saving weight:', error);
        return false;
    }
};

/**
 * Loads the entire weight history as a date-keyed object.
 * @returns {Promise<object>} Object mapping date strings to weight and timestamp
 */
export const loadWeightHistoryFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        return json ? JSON.parse(json) : {};
    } catch (error) {
        logger.error('Error loading weight history:', error);
        return {};
    }
};

/**
 * Retrieves the most recent weight entry.
 * @returns {Promise<object|null>} The latest weight entry, or null if none exists
 */
export const getLatestWeightFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        if (!json) return null;
        const history = JSON.parse(json);
        const dates = Object.keys(history).sort().reverse();
        return dates.length > 0 ? { date: dates[0], ...history[dates[0]] } : null;
    } catch (error) {
        logger.error('Error getting latest weight:', error);
        return null;
    }
};

/**
 * Retrieves weight entries within a date range.
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<Array>} Array of weight entry objects
 */
export const getWeightHistoryRange = async (startDate, endDate) => {
    try {
        const history = await loadWeightHistoryFromDB();
        return Object.entries(history)
            .filter(([date]) => date >= startDate && date <= endDate)
            .map(([date, data]) => ({ date, ...data }))
            .sort((a, b) => a.date.localeCompare(b.date));
    } catch (error) {
        logger.error('Error getting weight range:', error);
        return [];
    }
};

/**
 * Calculates monthly average weights for the last 12 months.
 * @returns {Promise<Array>} Array of monthly average objects in chronological order
 */
export const getMonthlyWeightAverages = async () => {
    try {
        const history = await loadWeightHistoryFromDB();
        const monthlyData = {};

        for (const [date, data] of Object.entries(history)) {
            const month = date.substring(0, 7);
            if (!monthlyData[month]) {
                monthlyData[month] = { total: 0, count: 0 };
            }
            monthlyData[month].total += data.weight;
            monthlyData[month].count++;
        }

        return Object.entries(monthlyData)
            .map(([month, data]) => ({ month, avg_weight: data.total / data.count }))
            .sort((a, b) => b.month.localeCompare(a.month))
            .slice(0, 12)
            .reverse();
    } catch (error) {
        logger.error('Error getting monthly averages:', error);
        return [];
    }
};

// ==================== DAILY DATA ====================

/**
 * Saves or replaces daily tracking data for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {object} data - The daily data to store
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveDailyDataToDB = async (date, data) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        const allData = json ? JSON.parse(json) : {};
        allData[date] = data;
        await AsyncStorage.setItem(STORAGE_KEYS.DAILY_DATA, JSON.stringify(allData));
        return true;
    } catch (error) {
        logger.error('Error saving daily data:', error);
        return false;
    }
};

/**
 * Loads all daily tracking data as a date-keyed object.
 * @returns {Promise<object>} Object mapping date strings to their data
 */
export const loadAllDailyDataFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        return json ? JSON.parse(json) : {};
    } catch (error) {
        logger.error('Error loading daily data:', error);
        return {};
    }
};

// ==================== UTILITY ====================

/**
 * Deletes all user data from AsyncStorage.
 * @returns {Promise<boolean>} True if cleared successfully, false on error
 */
export const clearAllDataFromDB = async () => {
    try {
        await AsyncStorage.multiRemove([
            STORAGE_KEYS.USER_PROFILE,
            STORAGE_KEYS.WEIGHT_HISTORY,
            STORAGE_KEYS.DAILY_DATA,
        ]);
        return true;
    } catch (error) {
        logger.error('Error clearing data:', error);
        return false;
    }
};

/**
 * Retrieves database statistics including entry counts and profile status.
 * @returns {Promise<object|null>} Stats object, or null on error
 */
export const getDatabaseStats = async () => {
    try {
        const profileJson = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
        const weightJson = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        const dailyJson = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_DATA);
        const ingredientsJson = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);

        return {
            weightEntries: weightJson ? Object.keys(JSON.parse(weightJson)).length : 0,
            dailyEntries: dailyJson ? Object.keys(JSON.parse(dailyJson)).length : 0,
            hasProfile: !!profileJson,
            ingredientsCount: ingredientsJson ? JSON.parse(ingredientsJson).length : 0,
            platform: 'web (AsyncStorage)',
        };
    } catch (error) {
        logger.error('Error getting stats:', error);
        return null;
    }
};

// ==================== INGREDIENTS ====================

/**
 * Saves a new ingredient to AsyncStorage.
 * @param {object} ingredient - Ingredient data
 * @returns {Promise<{success: boolean, id?: number, error?: Error}>} Result with success flag and inserted ID
 */
export const saveIngredientToDB = async (ingredient) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        const ingredients = json ? JSON.parse(json) : [];

        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        const newIngredient = {
            id: Date.now(), // Simple ID generation for web
            ...ingredient,
            pricePerKg,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        ingredients.push(newIngredient);
        await AsyncStorage.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(ingredients));
        return { success: true, id: newIngredient.id };
    } catch (error) {
        logger.error('Error saving ingredient:', error);
        return { success: false, error };
    }
};

/**
 * Loads all ingredients from AsyncStorage.
 * @returns {Promise<Array>} Array of ingredient objects
 */
export const loadAllIngredientsFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading ingredients:', error);
        return [];
    }
};

/**
 * Retrieves a single ingredient by its ID.
 * @param {number} id - The ingredient ID
 * @returns {Promise<object|null>} The ingredient object, or null if not found
 */
export const getIngredientByIdFromDB = async (id) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return null;
        const ingredients = JSON.parse(json);
        return ingredients.find(ing => ing.id === id) || null;
    } catch (error) {
        logger.error('Error getting ingredient:', error);
        return null;
    }
};

/**
 * Updates an existing ingredient in AsyncStorage.
 * @param {number} id - The ingredient ID to update
 * @param {object} ingredient - Updated ingredient data
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateIngredientInDB = async (id, ingredient) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return false;

        const ingredients = JSON.parse(json);
        const index = ingredients.findIndex(ing => ing.id === id);

        if (index === -1) return false;

        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        ingredients[index] = {
            ...ingredients[index],
            ...ingredient,
            pricePerKg,
            updatedAt: new Date().toISOString(),
        };

        await AsyncStorage.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(ingredients));
        return true;
    } catch (error) {
        logger.error('Error updating ingredient:', error);
        return false;
    }
};

/**
 * Deletes an ingredient from AsyncStorage by ID.
 * @param {number} id - The ingredient ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteIngredientFromDB = async (id) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return false;

        const ingredients = JSON.parse(json);
        const filtered = ingredients.filter(ing => ing.id !== id);

        await AsyncStorage.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(filtered));
        return true;
    } catch (error) {
        logger.error('Error deleting ingredient:', error);
        return false;
    }
};

// ==================== DISHES ====================

/**
 * Saves a new dish with its ingredients to AsyncStorage.
 * @param {object} dish - Dish data including name, servings, and ingredients array
 * @returns {Promise<{success: boolean, id?: number, error?: Error}>} Result with success flag and inserted ID
 */
export const saveDishToDB = async (dish) => {
    try {
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        const dishes = dishesJson ? JSON.parse(dishesJson) : [];

        const ingredientsJson = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        const allIngredients = ingredientsJson ? JSON.parse(ingredientsJson) : [];

        // Calculate totals
        let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalPrice = 0;

        for (const item of dish.ingredients) {
            const ingredient = allIngredients.find(i => i.id === item.ingredientId);
            if (ingredient) {
                const multiplier = item.grams / 100;
                totalCalories += ingredient.caloriesPer100g * multiplier;
                totalProtein += ingredient.proteinPer100g * multiplier;
                totalCarbs += ingredient.carbsPer100g * multiplier;
                totalFat += ingredient.fatPer100g * multiplier;
                totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
            }
        }

        const newDish = {
            id: Date.now(),
            name: dish.name,
            servings: dish.servings || 1,
            ingredients: dish.ingredients,
            totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        dishes.push(newDish);
        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify(dishes));
        return { success: true, id: newDish.id };
    } catch (error) {
        logger.error('Error saving dish:', error);
        return { success: false, error };
    }
};

/**
 * Loads all dishes from AsyncStorage.
 * @returns {Promise<Array>} Array of dish objects
 */
export const loadAllDishesFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading dishes:', error);
        return [];
    }
};

/**
 * Retrieves a single dish by its ID.
 * @param {number} id - The dish ID
 * @returns {Promise<object|null>} The dish object, or null if not found
 */
export const getDishByIdFromDB = async (id) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        if (!json) return null;
        const dishes = JSON.parse(json);
        return dishes.find(d => d.id === id) || null;
    } catch (error) {
        logger.error('Error getting dish:', error);
        return null;
    }
};

/**
 * Updates an existing dish and recalculates macro totals.
 * @param {number} id - The dish ID to update
 * @param {object} dish - Updated dish data including ingredients array
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateDishInDB = async (id, dish) => {
    try {
        const dishesJson = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        if (!dishesJson) return false;

        const dishes = JSON.parse(dishesJson);
        const index = dishes.findIndex(d => d.id === id);
        if (index === -1) return false;

        const ingredientsJson = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        const allIngredients = ingredientsJson ? JSON.parse(ingredientsJson) : [];

        // Calculate totals
        let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalPrice = 0;

        for (const item of dish.ingredients) {
            const ingredient = allIngredients.find(i => i.id === item.ingredientId);
            if (ingredient) {
                const multiplier = item.grams / 100;
                totalCalories += ingredient.caloriesPer100g * multiplier;
                totalProtein += ingredient.proteinPer100g * multiplier;
                totalCarbs += ingredient.carbsPer100g * multiplier;
                totalFat += ingredient.fatPer100g * multiplier;
                totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
            }
        }

        dishes[index] = {
            ...dishes[index],
            name: dish.name,
            servings: dish.servings || 1,
            ingredients: dish.ingredients,
            totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
            updatedAt: new Date().toISOString(),
        };

        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify(dishes));
        return true;
    } catch (error) {
        logger.error('Error updating dish:', error);
        return false;
    }
};

/**
 * Deletes a dish from AsyncStorage by ID.
 * @param {number} id - The dish ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteDishFromDB = async (id) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        if (!json) return false;

        const dishes = JSON.parse(json);
        const filtered = dishes.filter(d => d.id !== id);

        await AsyncStorage.setItem(STORAGE_KEYS.DISHES, JSON.stringify(filtered));
        return true;
    } catch (error) {
        logger.error('Error deleting dish:', error);
        return false;
    }
};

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

// ==================== WEEK PRESETS ====================

/**
 * Saves a new week preset with its day/slot/dish assignments.
 * @param {object} preset - Preset data with name and days object
 * @returns {Promise<{success: boolean, id?: string, error?: Error}>} Result with success flag and generated ID
 */
export const saveWeekPresetToDB = async (preset) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        const presets = json ? JSON.parse(json) : [];

        const newPreset = {
            id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
            name: preset.name,
            days: preset.days,
            createdAt: new Date().toISOString(),
        };

        presets.push(newPreset);
        await AsyncStorage.setItem(STORAGE_KEYS.WEEK_PRESETS, JSON.stringify(presets));
        return { success: true, id: newPreset.id };
    } catch (error) {
        logger.error('Error saving week preset:', error);
        return { success: false, error };
    }
};

/**
 * Loads all saved week presets.
 * @returns {Promise<Array>} Array of preset objects
 */
export const loadAllWeekPresetsFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading week presets:', error);
        return [];
    }
};

/**
 * Deletes a week preset by ID.
 * @param {string} id - The preset ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteWeekPresetFromDB = async (id) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        if (!json) return true;

        const presets = JSON.parse(json);
        const filtered = presets.filter(p => p.id !== id);
        await AsyncStorage.setItem(STORAGE_KEYS.WEEK_PRESETS, JSON.stringify(filtered));
        return true;
    } catch (error) {
        logger.error('Error deleting week preset:', error);
        return false;
    }
};

/**
 * Extracts meal plan data for a list of dates, indexed by day position.
 * @param {Array<string>} dates - Array of date strings representing the week
 * @returns {Promise<object>} Object mapping day index strings to slot/dish data
 */
export const getWeekMealDataFromDB = async (dates) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const plans = json ? JSON.parse(json) : {};
        const result = {};

        dates.forEach((dateStr, dayIndex) => {
            const dayPlan = plans[dateStr] || {};
            const slots = {};

            for (const [slot, entries] of Object.entries(dayPlan)) {
                const entriesArray = Array.isArray(entries) ? entries : [entries];
                const dishIds = entriesArray
                    .map(e => (typeof e === 'object' ? e.dishId : e))
                    .filter(Boolean);
                if (dishIds.length > 0) {
                    slots[slot] = dishIds;
                }
            }

            if (Object.keys(slots).length > 0) {
                result[String(dayIndex)] = slots;
            }
        });

        return result;
    } catch (error) {
        logger.error('Error extracting week meal data:', error);
        return {};
    }
};

// ==================== DYNAMIC SLOTS ====================

/**
 * Saves or replaces the dynamic meal slots configuration for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @param {Array} slots - Array of dynamic slot definitions
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveDynamicSlotsToDB = async (date, slots) => {
    try {
        const key = `@fit_fuel_dynamic_slots_${date}`;
        await AsyncStorage.setItem(key, JSON.stringify(slots));
        return true;
    } catch (error) {
        logger.error('Error saving dynamic slots:', error);
        return false;
    }
};

/**
 * Loads the dynamic meal slots configuration for a given date.
 * @param {string} date - The date string (YYYY-MM-DD)
 * @returns {Promise<Array>} Array of dynamic slot definitions, or empty array if none
 */
export const loadDynamicSlotsFromDB = async (date) => {
    try {
        const key = `@fit_fuel_dynamic_slots_${date}`;
        const json = await AsyncStorage.getItem(key);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading dynamic slots:', error);
        return [];
    }
};

// ==================== APP SETTINGS ====================

/**
 * Saves or replaces an application setting by key.
 * @param {string} key - The setting key
 * @param {*} value - The setting value (serialized as JSON)
 * @returns {Promise<boolean>} True if saved successfully, false on error
 */
export const saveAppSettingToDB = async (key, value) => {
    try {
        const storageKey = `@fit_fuel_setting_${key}`;
        await AsyncStorage.setItem(storageKey, JSON.stringify(value));
        return true;
    } catch (error) {
        logger.error('Error saving app setting:', error);
        return false;
    }
};

/**
 * Loads an application setting by key.
 * @param {string} key - The setting key to retrieve
 * @returns {Promise<*>} The parsed setting value, or null if not found
 */
export const loadAppSettingFromDB = async (key) => {
    try {
        const storageKey = `@fit_fuel_setting_${key}`;
        const json = await AsyncStorage.getItem(storageKey);
        return json ? JSON.parse(json) : null;
    } catch (error) {
        logger.error('Error loading app setting:', error);
        return null;
    }
};
