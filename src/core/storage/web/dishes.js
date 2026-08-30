import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:dishes');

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
