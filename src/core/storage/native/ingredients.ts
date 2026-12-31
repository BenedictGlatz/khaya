import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import { readMicronutrients, readSugarFibre } from '@core/calculations';
import type { Micronutrients, SugarFibre } from '@core/calculations';
import type { Ingredient, IngredientInput, SaveResult } from '../types';

const logger = createLogger('DB:ingredients');

/** A row of the `ingredients` table. */
interface IngredientRow {
    id: number;
    name: string;
    grams_per_package: number;
    grams_in_stock: number;
    calories_per_100g: number;
    protein_per_100g: number;
    carbs_per_100g: number;
    fat_per_100g: number;
    price_per_package: number;
    price_per_kg: number;
    store_section: string | null;
    micronutrients_json: string | null;
    sugar_fibre_json: string | null;
    created_at: string;
    updated_at: string;
}

// The stored vitamins and minerals; text that is no JSON counts as none.
const parseMicronutrients = (json: string): Micronutrients => {
    try {
        return readMicronutrients(JSON.parse(json));
    } catch (error) {
        logger.warn('Unreadable micronutrients:', error);
        return {};
    }
};

/**
 * Sugar and fibre read from their column (#567); text that is no JSON counts as unknown.
 * @param json - The column's text
 * @returns The known values
 */
export const parseSugarFibre = (json: string): SugarFibre => {
    try {
        return readSugarFibre(JSON.parse(json));
    } catch (error) {
        logger.warn('Unreadable sugar and fibre:', error);
        return {};
    }
};

/**
 * Map an `ingredients` row to the app's camelCase shape.
 * @param row - Row as SQLite returns it
 * @returns The ingredient
 */
const toIngredient = (row: IngredientRow): Ingredient => ({
    id: row.id,
    name: row.name,
    gramsPerPackage: row.grams_per_package,
    gramsInStock: row.grams_in_stock,
    caloriesPer100g: row.calories_per_100g,
    proteinPer100g: row.protein_per_100g,
    carbsPer100g: row.carbs_per_100g,
    fatPer100g: row.fat_per_100g,
    pricePerPackage: row.price_per_package,
    pricePerKg: row.price_per_kg,
    storeSection: row.store_section || null,
    ...(row.micronutrients_json ? { micronutrients: parseMicronutrients(row.micronutrients_json) } : {}),
    ...(row.sugar_fibre_json ? { sugarFibre: parseSugarFibre(row.sugar_fibre_json) } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
});

// ==================== INGREDIENTS ====================

/**
 * Saves a new ingredient to the database.
 * @param ingredient - Ingredient data
 * @returns Result with success flag and inserted ID
 */
export const saveIngredientToDB = async (ingredient: IngredientInput): Promise<SaveResult<number>> => {
    try {
        const database = await getDatabase();
        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        const result = await database.runAsync(
            `INSERT INTO ingredients (name, grams_per_package, grams_in_stock, calories_per_100g,
                protein_per_100g, carbs_per_100g, fat_per_100g, price_per_package, price_per_kg,
                store_section, micronutrients_json, sugar_fibre_json, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [ingredient.name, ingredient.gramsPerPackage, ingredient.gramsInStock || 0,
                ingredient.caloriesPer100g, ingredient.proteinPer100g, ingredient.carbsPer100g,
                ingredient.fatPer100g, ingredient.pricePerPackage, pricePerKg,
                ingredient.storeSection || null,
                ingredient.micronutrients ? JSON.stringify(ingredient.micronutrients) : null,
                ingredient.sugarFibre ? JSON.stringify(ingredient.sugarFibre) : null,
                new Date().toISOString(), new Date().toISOString()],
        );
        return { success: true, id: result.lastInsertRowId };
    } catch (error) {
        logger.error('Error saving ingredient:', error);
        return { success: false, error };
    }
};

/**
 * Loads all ingredients from the database, ordered by store section and name.
 * @returns Array of ingredient objects
 */
export const loadAllIngredientsFromDB = async (): Promise<Ingredient[]> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<IngredientRow>('SELECT * FROM ingredients ORDER BY store_section ASC, name ASC');
        return rows.map(toIngredient);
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
        const database = await getDatabase();
        const row = await database.getFirstAsync<IngredientRow>('SELECT * FROM ingredients WHERE id = ?', [id]);
        return row ? toIngredient(row) : null;
    } catch (error) {
        logger.error('Error getting ingredient:', error);
        return null;
    }
};

/**
 * Updates an existing ingredient in the database.
 * @param id - The ingredient ID to update
 * @param ingredient - Updated ingredient data
 * @returns True if updated successfully, false on error
 */
export const updateIngredientInDB = async (id: number, ingredient: IngredientInput): Promise<boolean> => {
    try {
        const database = await getDatabase();
        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        await database.runAsync(
            // Values that were not passed stay as they are, as on the web.
            `UPDATE ingredients SET name = ?, grams_per_package = ?, grams_in_stock = ?,
                calories_per_100g = ?, protein_per_100g = ?, carbs_per_100g = ?, fat_per_100g = ?,
                price_per_package = ?, price_per_kg = ?, store_section = ?,
                micronutrients_json = COALESCE(?, micronutrients_json),
                sugar_fibre_json = COALESCE(?, sugar_fibre_json), updated_at = ?
             WHERE id = ?`,
            [ingredient.name, ingredient.gramsPerPackage, ingredient.gramsInStock || 0,
                ingredient.caloriesPer100g, ingredient.proteinPer100g, ingredient.carbsPer100g,
                ingredient.fatPer100g, ingredient.pricePerPackage, pricePerKg,
                ingredient.storeSection || null,
                ingredient.micronutrients ? JSON.stringify(ingredient.micronutrients) : null,
                ingredient.sugarFibre ? JSON.stringify(ingredient.sugarFibre) : null,
                new Date().toISOString(), id],
        );
        return true;
    } catch (error) {
        logger.error('Error updating ingredient:', error);
        return false;
    }
};

/**
 * Deletes an ingredient from the database by ID.
 * @param id - The ingredient ID to delete
 * @returns True if deleted successfully, false on error
 */
export const deleteIngredientFromDB = async (id: number): Promise<boolean> => {
    try {
        const database = await getDatabase();
        await database.runAsync('DELETE FROM ingredients WHERE id = ?', [id]);
        return true;
    } catch (error) {
        logger.error('Error deleting ingredient:', error);
        return false;
    }
};
