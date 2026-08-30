import {
    deleteDishFromDB,
    getDishByIdFromDB,
    loadAllDishesFromDB,
    saveDishToDB,
    updateDishInDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== DISHES ====================

/**
 * Save a new dish to the database.
 * @param {object} dish - Dish data with ingredients
 * @returns {Promise<*>} Save result with generated ID
 */
export const saveDish = async (dish) => {
    await ensureDbInitialized();
    return saveDishToDB(dish);
};

/**
 * Load all dishes from the database.
 * @returns {Promise<Array>} Array of all dishes
 */
export const loadAllDishes = async () => {
    await ensureDbInitialized();
    return loadAllDishesFromDB();
};

/**
 * Get a single dish by ID.
 * @param {number} id - Dish ID
 * @returns {Promise<object|null>} Dish data or null
 */
export const getDishById = async (id) => {
    await ensureDbInitialized();
    return getDishByIdFromDB(id);
};

/**
 * Update an existing dish.
 * @param {number} id - Dish ID
 * @param {object} dish - Updated dish data
 * @returns {Promise<*>} Update result
 */
export const updateDish = async (id, dish) => {
    await ensureDbInitialized();
    return updateDishInDB(id, dish);
};

/**
 * Delete a dish by ID.
 * @param {number} id - Dish ID
 * @returns {Promise<*>} Delete result
 */
export const deleteDish = async (id) => {
    await ensureDbInitialized();
    return deleteDishFromDB(id);
};
