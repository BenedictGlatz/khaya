import {
    deleteIngredientFromDB,
    getIngredientByIdFromDB,
    loadAllIngredientsFromDB,
    refreshDishTotalsForIngredientInDB,
    saveIngredientToDB,
    updateIngredientInDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { Ingredient, IngredientInput, SaveResult } from '../types';

// ==================== INGREDIENTS ====================

/**
 * Save a new ingredient to the database.
 * @param ingredient - Ingredient data
 * @returns Save result with generated ID
 */
export const saveIngredient = async (ingredient: IngredientInput): Promise<SaveResult<number>> => {
    await ensureDbInitialized();
    return saveIngredientToDB(ingredient);
};

/**
 * Load all ingredients from the database.
 * @returns Array of all ingredients
 */
export const loadAllIngredients = async (): Promise<Ingredient[]> => {
    await ensureDbInitialized();
    return loadAllIngredientsFromDB();
};

/**
 * Get a single ingredient by ID.
 * @param id - Ingredient ID
 * @returns Ingredient data or null
 */
export const getIngredientById = async (id: number): Promise<Ingredient | null> => {
    await ensureDbInitialized();
    return getIngredientByIdFromDB(id);
};

/**
 * Update an existing ingredient, then recalculate the totals of every dish that uses it, so a
 * dish shows the new calories at once rather than only after it is edited itself.
 * @param id - Ingredient ID
 * @param ingredient - Updated ingredient data
 * @returns Update result
 */
export const updateIngredient = async (id: number, ingredient: IngredientInput): Promise<boolean> => {
    await ensureDbInitialized();
    const updated = await updateIngredientInDB(id, ingredient);
    if (!updated) return false;
    return refreshDishTotalsForIngredientInDB(id);
};

/**
 * Delete an ingredient by ID.
 * @param id - Ingredient ID
 * @returns Delete result
 */
export const deleteIngredient = async (id: number): Promise<boolean> => {
    await ensureDbInitialized();
    return deleteIngredientFromDB(id);
};
