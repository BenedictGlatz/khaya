import {
    deleteIngredientFromDB,
    getIngredientByIdFromDB,
    loadAllIngredientsFromDB,
    saveIngredientToDB,
    updateIngredientInDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== INGREDIENTS ====================

/**
 * Save a new ingredient to the database.
 * @param {object} ingredient - Ingredient data
 * @returns {Promise<*>} Save result with generated ID
 */
export const saveIngredient = async (ingredient) => {
    await ensureDbInitialized();
    return saveIngredientToDB(ingredient);
};

/**
 * Load all ingredients from the database.
 * @returns {Promise<Array>} Array of all ingredients
 */
export const loadAllIngredients = async () => {
    await ensureDbInitialized();
    return loadAllIngredientsFromDB();
};

/**
 * Get a single ingredient by ID.
 * @param {number} id - Ingredient ID
 * @returns {Promise<object|null>} Ingredient data or null
 */
export const getIngredientById = async (id) => {
    await ensureDbInitialized();
    return getIngredientByIdFromDB(id);
};

/**
 * Update an existing ingredient.
 * @param {number} id - Ingredient ID
 * @param {object} ingredient - Updated ingredient data
 * @returns {Promise<*>} Update result
 */
export const updateIngredient = async (id, ingredient) => {
    await ensureDbInitialized();
    return updateIngredientInDB(id, ingredient);
};

/**
 * Delete an ingredient by ID.
 * @param {number} id - Ingredient ID
 * @returns {Promise<*>} Delete result
 */
export const deleteIngredient = async (id) => {
    await ensureDbInitialized();
    return deleteIngredientFromDB(id);
};
