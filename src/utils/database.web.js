/**
 * Database module for Web platform
 * Uses AsyncStorage as fallback since SQLite is not available on web
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeProfileSettings } from './calculations';
import { createLogger } from './logger';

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

// Initialize (no-op for web)
export const initDatabase = async () => {
    logger.info('Using AsyncStorage for web platform');
    return true;
};

// ==================== USER PROFILE ====================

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

export const loadWeightHistoryFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_HISTORY);
        return json ? JSON.parse(json) : {};
    } catch (error) {
        logger.error('Error loading weight history:', error);
        return {};
    }
};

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

export const loadAllIngredientsFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading ingredients:', error);
        return [];
    }
};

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

export const loadAllDishesFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.DISHES);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading dishes:', error);
        return [];
    }
};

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

export const saveMealPlanItemToDB = async (date, mealSlot, dishId) => {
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
        };
        plans[date][mealSlot].push(newEntry);

        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
        return true;
    } catch (error) {
        logger.error('Error saving meal plan item:', error);
        return false;
    }
};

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

                const dish = dishes.find(d => d.id === dishId);
                if (dish) {
                    return {
                        entryId: entryId,
                        dishId: dish.id,
                        dishName: dish.name,
                        calories: dish.totalCalories,
                        protein: dish.totalProtein,
                        carbs: dish.totalCarbs,
                        fat: dish.totalFat,
                        price: dish.totalPrice,
                        servings: dish.servings,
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

                        const dish = dishes.find(d => d.id === dishId);
                        if (dish) {
                            return {
                                entryId: entryId,
                                dishId: dish.id,
                                dishName: dish.name,
                                calories: dish.totalCalories,
                                protein: dish.totalProtein,
                                carbs: dish.totalCarbs,
                                fat: dish.totalFat,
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
 * Returns an array of dishId values for all slots across the range.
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
 * Bulk-update gramsInStock for multiple ingredients.
 * @param {Array<{id: number, gramsInStock: number}>} updates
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

// ==================== WEEK PRESETS ====================

/**
 * Save a week preset.
 * @param {{ name: string, days: Object }} preset
 *   days shape: { '0': { breakfast: [dishId, ...], lunch: [...], ... }, '1': {...}, ... }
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
 * Load all saved week presets.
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
 * Delete a week preset by id.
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
 * Extract raw meal plan data for 7 dates as a preset-friendly format.
 * @param {string[]} dates – array of 7 YYYY-MM-DD strings
 * @returns {{ '0': { slot: [dishId, ...] }, '1': {...}, ... }}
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
