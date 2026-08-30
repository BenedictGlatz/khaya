import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:ingredients');

// ==================== INGREDIENTS ====================

/**
 * Saves a new ingredient to the database.
 * @param {object} ingredient - Ingredient data
 * @returns {Promise<{success: boolean, id?: number, error?: Error}>} Result with success flag and inserted ID
 */
export const saveIngredientToDB = async (ingredient) => {
    try {
        const database = await getDatabase();
        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        const result = await database.runAsync(
            `INSERT INTO ingredients (name, grams_per_package, grams_in_stock, calories_per_100g,
                protein_per_100g, carbs_per_100g, fat_per_100g, price_per_package, price_per_kg,
                store_section, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [ingredient.name, ingredient.gramsPerPackage, ingredient.gramsInStock || 0,
                ingredient.caloriesPer100g, ingredient.proteinPer100g, ingredient.carbsPer100g,
                ingredient.fatPer100g, ingredient.pricePerPackage, pricePerKg,
                ingredient.storeSection || null,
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
 * @returns {Promise<Array>} Array of ingredient objects
 */
export const loadAllIngredientsFromDB = async () => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync('SELECT * FROM ingredients ORDER BY store_section ASC, name ASC');
        return rows.map(row => ({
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
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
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
        const database = await getDatabase();
        const row = await database.getFirstAsync('SELECT * FROM ingredients WHERE id = ?', [id]);
        if (!row) return null;

        return {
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
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };
    } catch (error) {
        logger.error('Error getting ingredient:', error);
        return null;
    }
};

/**
 * Updates an existing ingredient in the database.
 * @param {number} id - The ingredient ID to update
 * @param {object} ingredient - Updated ingredient data
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateIngredientInDB = async (id, ingredient) => {
    try {
        const database = await getDatabase();
        // Calculate price per kg
        const pricePerKg = ingredient.pricePerPackage / (ingredient.gramsPerPackage / 1000);

        await database.runAsync(
            `UPDATE ingredients SET name = ?, grams_per_package = ?, grams_in_stock = ?,
                calories_per_100g = ?, protein_per_100g = ?, carbs_per_100g = ?, fat_per_100g = ?,
                price_per_package = ?, price_per_kg = ?, store_section = ?, updated_at = ?
             WHERE id = ?`,
            [ingredient.name, ingredient.gramsPerPackage, ingredient.gramsInStock || 0,
                ingredient.caloriesPer100g, ingredient.proteinPer100g, ingredient.carbsPer100g,
                ingredient.fatPer100g, ingredient.pricePerPackage, pricePerKg,
                ingredient.storeSection || null,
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
 * @param {number} id - The ingredient ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteIngredientFromDB = async (id) => {
    try {
        const database = await getDatabase();
        await database.runAsync('DELETE FROM ingredients WHERE id = ?', [id]);
        return true;
    } catch (error) {
        logger.error('Error deleting ingredient:', error);
        return false;
    }
};
