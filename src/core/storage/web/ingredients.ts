import entryStore from '../entryStore';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS, nextId } from './keys';
import type { Ingredient, IngredientInput, SaveResult } from '../types';

const logger = createLogger('WebDB:ingredients');

// ==================== INGREDIENTS ====================

/**
 * Saves a new ingredient to the store.
 * @param ingredient - Ingredient data
 * @returns Result with success flag and inserted ID
 */
export const saveIngredientToDB = async (ingredient: IngredientInput): Promise<SaveResult<number>> => {
    try {
        const json = await entryStore.getItem(STORAGE_KEYS.INGREDIENTS);
        const ingredients: Ingredient[] = json ? JSON.parse(json) : [];

        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        const newIngredient: Ingredient = {
            id: nextId(ingredients, Date.now()),
            gramsInStock: 0,
            storeSection: null,
            ...ingredient,
            pricePerKg,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        ingredients.push(newIngredient);
        await entryStore.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(ingredients));
        return { success: true, id: newIngredient.id };
    } catch (error) {
        logger.error('Error saving ingredient:', error);
        return { success: false, error };
    }
};

/**
 * Loads all ingredients from the store.
 * @returns Array of ingredient objects
 */
export const loadAllIngredientsFromDB = async (): Promise<Ingredient[]> => {
    try {
        const json = await entryStore.getItem(STORAGE_KEYS.INGREDIENTS);
        return json ? (JSON.parse(json) as Ingredient[]) : [];
    } catch (error) {
        logger.error('Error loading ingredients:', error);
        return [];
    }
};

/**
 * Retrieves a single ingredient by its ID.
 * @param id - The ingredient ID
 * @returns The ingredient object, or null if not found
 */
export const getIngredientByIdFromDB = async (id: number): Promise<Ingredient | null> => {
    try {
        const json = await entryStore.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return null;
        const ingredients = JSON.parse(json) as Ingredient[];
        return ingredients.find(ing => ing.id === id) || null;
    } catch (error) {
        logger.error('Error getting ingredient:', error);
        return null;
    }
};

/**
 * Updates an existing ingredient in the store.
 * @param id - The ingredient ID to update
 * @param ingredient - Updated ingredient data
 * @returns True if updated successfully, false on error
 */
export const updateIngredientInDB = async (id: number, ingredient: IngredientInput): Promise<boolean> => {
    try {
        const json = await entryStore.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return false;

        const ingredients = JSON.parse(json) as Ingredient[];
        const index = ingredients.findIndex(ing => ing.id === id);

        if (index === -1) return false;

        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        const current = ingredients[index] as Ingredient;
        ingredients[index] = {
            ...current,
            ...ingredient,
            // Values that were not passed stay as they are, as on native.
            micronutrients: ingredient.micronutrients ?? current.micronutrients,
            sugarFibre: ingredient.sugarFibre ?? current.sugarFibre,
            pricePerKg,
            updatedAt: new Date().toISOString(),
        };

        await entryStore.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(ingredients));
        return true;
    } catch (error) {
        logger.error('Error updating ingredient:', error);
        return false;
    }
};

/**
 * Deletes an ingredient from the store by ID.
 * @param id - The ingredient ID to delete
 * @returns True if deleted successfully, false on error
 */
export const deleteIngredientFromDB = async (id: number): Promise<boolean> => {
    try {
        const json = await entryStore.getItem(STORAGE_KEYS.INGREDIENTS);
        if (!json) return false;

        const ingredients = JSON.parse(json) as Ingredient[];
        const filtered = ingredients.filter(ing => ing.id !== id);

        await entryStore.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(filtered));
        return true;
    } catch (error) {
        logger.error('Error deleting ingredient:', error);
        return false;
    }
};
