import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import { getIngredientByIdFromDB } from './ingredients';

const logger = createLogger('DB:dishes');

// ==================== DISHES ====================

/**
 * Saves a new dish with its ingredients to the database.
 * @param {object} dish - Dish data including name, servings, and ingredients array
 * @returns {Promise<{success: boolean, id?: number, error?: Error}>} Result with success flag and inserted ID
 */
export const saveDishToDB = async (dish) => {
    try {
        const database = await getDatabase();

        // Calculate totals based on ingredients
        let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalPrice = 0;

        for (const item of dish.ingredients) {
            const ingredient = await getIngredientByIdFromDB(item.ingredientId);
            if (ingredient) {
                const multiplier = item.grams / 100;
                totalCalories += ingredient.caloriesPer100g * multiplier;
                totalProtein += ingredient.proteinPer100g * multiplier;
                totalCarbs += ingredient.carbsPer100g * multiplier;
                totalFat += ingredient.fatPer100g * multiplier;
                totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
            }
        }

        const result = await database.runAsync(
            `INSERT INTO dishes (name, servings, total_calories, total_protein, total_carbs, total_fat, total_price, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [dish.name, dish.servings || 1, totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
                new Date().toISOString(), new Date().toISOString()],
        );

        const dishId = result.lastInsertRowId;

        // Insert dish ingredients
        for (const item of dish.ingredients) {
            await database.runAsync(
                `INSERT INTO dish_ingredients (dish_id, ingredient_id, grams) VALUES (?, ?, ?)`,
                [dishId, item.ingredientId, item.grams],
            );
        }

        return { success: true, id: dishId };
    } catch (error) {
        logger.error('Error saving dish:', error);
        return { success: false, error };
    }
};

/**
 * Loads all dishes with their ingredients from the database.
 * @returns {Promise<Array>} Array of dish objects with nested ingredients
 */
export const loadAllDishesFromDB = async () => {
    try {
        const database = await getDatabase();
        const dishes = await database.getAllAsync('SELECT * FROM dishes ORDER BY name ASC');

        // Load all dish_ingredients in one query and group by dish_id
        const allDishIngredients = await database.getAllAsync(
            `SELECT di.dish_id, di.ingredient_id, di.grams, i.name as ingredient_name
             FROM dish_ingredients di
             JOIN ingredients i ON di.ingredient_id = i.id`,
        );
        const ingredientsByDish = {};
        for (const row of allDishIngredients) {
            if (!ingredientsByDish[row.dish_id]) ingredientsByDish[row.dish_id] = [];
            ingredientsByDish[row.dish_id].push({
                ingredientId: row.ingredient_id,
                ingredientName: row.ingredient_name,
                grams: row.grams,
            });
        }

        return dishes.map(row => ({
            id: row.id,
            name: row.name,
            servings: row.servings,
            totalCalories: row.total_calories,
            totalProtein: row.total_protein,
            totalCarbs: row.total_carbs,
            totalFat: row.total_fat,
            totalPrice: row.total_price,
            ingredients: ingredientsByDish[row.id] || [],
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
    } catch (error) {
        logger.error('Error loading dishes:', error);
        return [];
    }
};

/**
 * Retrieves a single dish with its ingredients by ID.
 * @param {number} id - The dish ID
 * @returns {Promise<object|null>} The dish object with ingredients, or null if not found
 */
export const getDishByIdFromDB = async (id) => {
    try {
        const database = await getDatabase();
        const dish = await database.getFirstAsync('SELECT * FROM dishes WHERE id = ?', [id]);
        if (!dish) return null;

        // Get dish ingredients
        const ingredientRows = await database.getAllAsync(
            `SELECT di.*, i.name as ingredient_name FROM dish_ingredients di
             JOIN ingredients i ON di.ingredient_id = i.id
             WHERE di.dish_id = ?`,
            [id],
        );

        return {
            id: dish.id,
            name: dish.name,
            servings: dish.servings,
            totalCalories: dish.total_calories,
            totalProtein: dish.total_protein,
            totalCarbs: dish.total_carbs,
            totalFat: dish.total_fat,
            totalPrice: dish.total_price,
            ingredients: ingredientRows.map(r => ({
                ingredientId: r.ingredient_id,
                ingredientName: r.ingredient_name,
                grams: r.grams,
            })),
            createdAt: dish.created_at,
            updatedAt: dish.updated_at,
        };
    } catch (error) {
        logger.error('Error getting dish:', error);
        return null;
    }
};

/**
 * Updates an existing dish and its ingredients, recalculating macro totals.
 * @param {number} id - The dish ID to update
 * @param {object} dish - Updated dish data including ingredients array
 * @returns {Promise<boolean>} True if updated successfully, false on error
 */
export const updateDishInDB = async (id, dish) => {
    try {
        const database = await getDatabase();

        // Calculate totals
        let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalPrice = 0;

        for (const item of dish.ingredients) {
            const ingredient = await getIngredientByIdFromDB(item.ingredientId);
            if (ingredient) {
                const multiplier = item.grams / 100;
                totalCalories += ingredient.caloriesPer100g * multiplier;
                totalProtein += ingredient.proteinPer100g * multiplier;
                totalCarbs += ingredient.carbsPer100g * multiplier;
                totalFat += ingredient.fatPer100g * multiplier;
                totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
            }
        }

        await database.runAsync(
            `UPDATE dishes SET name = ?, servings = ?, total_calories = ?, total_protein = ?,
             total_carbs = ?, total_fat = ?, total_price = ?, updated_at = ? WHERE id = ?`,
            [dish.name, dish.servings || 1, totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
                new Date().toISOString(), id],
        );

        // Delete old ingredients and insert new ones
        await database.runAsync('DELETE FROM dish_ingredients WHERE dish_id = ?', [id]);

        for (const item of dish.ingredients) {
            await database.runAsync(
                `INSERT INTO dish_ingredients (dish_id, ingredient_id, grams) VALUES (?, ?, ?)`,
                [id, item.ingredientId, item.grams],
            );
        }

        return true;
    } catch (error) {
        logger.error('Error updating dish:', error);
        return false;
    }
};

/**
 * Deletes a dish and its ingredient associations from the database.
 * @param {number} id - The dish ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteDishFromDB = async (id) => {
    try {
        const database = await getDatabase();
        await database.runAsync('DELETE FROM dish_ingredients WHERE dish_id = ?', [id]);
        await database.runAsync('DELETE FROM dishes WHERE id = ?', [id]);
        return true;
    } catch (error) {
        logger.error('Error deleting dish:', error);
        return false;
    }
};
