import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:ingredients');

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
