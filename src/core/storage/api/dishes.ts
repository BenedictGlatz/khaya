import {
    deleteDishFromDB,
    getDishByIdFromDB,
    loadAllDishesFromDB,
    saveDishToDB,
    updateDishInDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { Dish, DishInput, SaveResult } from '../types';

// ==================== DISHES ====================

/**
 * Save a new dish to the database.
 * @param dish - Dish data with ingredients
 * @returns Save result with generated ID
 */
export const saveDish = async (dish: DishInput): Promise<SaveResult<number>> => {
    await ensureDbInitialized();
    return saveDishToDB(dish);
};

/**
 * Load all dishes from the database.
 * @returns Array of all dishes
 */
export const loadAllDishes = async (): Promise<Dish[]> => {
    await ensureDbInitialized();
    return loadAllDishesFromDB();
};

/**
 * Get a single dish by ID.
 * @param id - Dish ID
 * @returns Dish data or null
 */
export const getDishById = async (id: number): Promise<Dish | null> => {
    await ensureDbInitialized();
    return getDishByIdFromDB(id);
};

/**
 * Update an existing dish.
 * @param id - Dish ID
 * @param dish - Updated dish data
 * @returns Update result
 */
export const updateDish = async (id: number, dish: DishInput): Promise<boolean> => {
    await ensureDbInitialized();
    return updateDishInDB(id, dish);
};

/**
 * Delete a dish by ID.
 * @param id - Dish ID
 * @returns Delete result
 */
export const deleteDish = async (id: number): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteDishFromDB(id);
};
