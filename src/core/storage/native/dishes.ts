import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import { getIngredientByIdFromDB } from './ingredients';
import type { Dish, DishIngredient, DishInput, SaveResult } from '../types';
import { storedDishImage } from '../storedDishImage';
import { readDishMealKind } from '@core/utils/dishMealKind';

const logger = createLogger('DB:dishes');

/** A row of the `dishes` table. */
interface DishRow {
    id: number;
    name: string;
    servings: number;
    total_calories: number;
    total_protein: number;
    total_carbs: number;
    total_fat: number;
    total_price: number;
    /** Missing in rows read before the column existed. */
    image?: string | null;
    /** Missing in rows read before the column existed. */
    pending_image?: string | null;
    /** Missing in rows read before the column existed. */
    meal_kind?: string | null;
    created_at: string;
    updated_at: string;
}

/** A `dish_ingredients` row joined with the ingredient's name. */
interface DishIngredientRow {
    dish_id: number;
    ingredient_id: number;
    grams: number;
    ingredient_name: string;
}

type DishTotals = Pick<Dish, 'totalCalories' | 'totalProtein' | 'totalCarbs' | 'totalFat' | 'totalPrice'>;

/**
 * Add up a recipe's nutrition and price from its ingredient lines.
 * Lines whose ingredient no longer exists are skipped.
 * @param items - Ingredient lines with grams
 * @returns Totals for the whole recipe
 */
const computeDishTotals = async (items: DishIngredient[]): Promise<DishTotals> => {
    const totals: DishTotals = { totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, totalPrice: 0 };
    for (const item of items) {
        const ingredient = await getIngredientByIdFromDB(item.ingredientId);
        if (ingredient) {
            const multiplier = item.grams / 100;
            totals.totalCalories += ingredient.caloriesPer100g * multiplier;
            totals.totalProtein += ingredient.proteinPer100g * multiplier;
            totals.totalCarbs += ingredient.carbsPer100g * multiplier;
            totals.totalFat += ingredient.fatPer100g * multiplier;
            totals.totalPrice += (ingredient.pricePerKg / 1000) * item.grams;
        }
    }
    return totals;
};

/**
 * Map a `dishes` row and its ingredient lines to the app's shape.
 * @param row - Row as SQLite returns it
 * @param ingredients - The dish's ingredient lines
 * @returns The dish
 */
const toDish = (row: DishRow, ingredients: DishIngredient[]): Dish => ({
    id: row.id,
    name: row.name,
    servings: row.servings,
    totalCalories: row.total_calories,
    totalProtein: row.total_protein,
    totalCarbs: row.total_carbs,
    totalFat: row.total_fat,
    totalPrice: row.total_price,
    ingredients,
    image: row.image ?? null,
    pendingImage: row.pending_image ?? null,
    mealKind: readDishMealKind(row.meal_kind),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
});

/**
 * Map a joined `dish_ingredients` row to an ingredient line.
 * @param row - Joined row
 * @returns The ingredient line
 */
const toDishIngredient = (row: DishIngredientRow): DishIngredient => ({
    ingredientId: row.ingredient_id,
    ingredientName: row.ingredient_name,
    grams: row.grams,
});

// ==================== DISHES ====================

/**
 * Saves a new dish with its ingredients to the database.
 * @param dish - Dish data including name, servings, and ingredients array
 * @returns Result with success flag and inserted ID
 */
export const saveDishToDB = async (dish: DishInput): Promise<SaveResult<number>> => {
    try {
        const database = await getDatabase();

        const { totalCalories, totalProtein, totalCarbs, totalFat, totalPrice } = await computeDishTotals(dish.ingredients);

        const result = await database.runAsync(
            `INSERT INTO dishes (name, servings, total_calories, total_protein, total_carbs, total_fat, total_price, image, pending_image, meal_kind, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [dish.name, dish.servings || 1, totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
                storedDishImage(dish.image), storedDishImage(dish.pendingImage), readDishMealKind(dish.mealKind), new Date().toISOString(), new Date().toISOString()],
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
 * @returns Array of dish objects with nested ingredients
 */
export const loadAllDishesFromDB = async (): Promise<Dish[]> => {
    try {
        const database = await getDatabase();
        const dishes = await database.getAllAsync<DishRow>('SELECT * FROM dishes ORDER BY name ASC');

        // Load all dish_ingredients in one query and group by dish_id
        const allDishIngredients = await database.getAllAsync<DishIngredientRow>(
            `SELECT di.dish_id, di.ingredient_id, di.grams, i.name as ingredient_name
             FROM dish_ingredients di
             JOIN ingredients i ON di.ingredient_id = i.id`,
        );
        const ingredientsByDish: Record<number, DishIngredient[]> = {};
        for (const row of allDishIngredients) {
            (ingredientsByDish[row.dish_id] ??= []).push(toDishIngredient(row));
        }

        return dishes.map(row => toDish(row, ingredientsByDish[row.id] || []));
    } catch (error) {
        logger.error('Error loading dishes:', error);
        return [];
    }
};

/**
 * Retrieves a single dish with its ingredients by ID.
 * @param id - The dish ID
 * @returns The dish object with ingredients, or null if not found
 */
export const getDishByIdFromDB = async (id: number): Promise<Dish | null> => {
    try {
        const database = await getDatabase();
        const dish = await database.getFirstAsync<DishRow>('SELECT * FROM dishes WHERE id = ?', [id]);
        if (!dish) return null;

        // Get dish ingredients
        const ingredientRows = await database.getAllAsync<DishIngredientRow>(
            `SELECT di.*, i.name as ingredient_name FROM dish_ingredients di
             JOIN ingredients i ON di.ingredient_id = i.id
             WHERE di.dish_id = ?`,
            [id],
        );

        return toDish(dish, ingredientRows.map(toDishIngredient));
    } catch (error) {
        logger.error('Error getting dish:', error);
        return null;
    }
};

/**
 * Updates an existing dish and its ingredients, recalculating macro totals.
 * @param id - The dish ID to update
 * @param dish - Updated dish data including ingredients array
 * @returns True if updated successfully, false on error
 */
export const updateDishInDB = async (id: number, dish: DishInput): Promise<boolean> => {
    try {
        const database = await getDatabase();

        const { totalCalories, totalProtein, totalCarbs, totalFat, totalPrice } = await computeDishTotals(dish.ingredients);

        await database.runAsync(
            `UPDATE dishes SET name = ?, servings = ?, total_calories = ?, total_protein = ?,
             total_carbs = ?, total_fat = ?, total_price = ?, updated_at = ? WHERE id = ?`,
            [dish.name, dish.servings || 1, totalCalories, totalProtein, totalCarbs, totalFat, totalPrice,
                new Date().toISOString(), id],
        );
        // Left out, the picture stays as it is; null removes it.
        if (dish.image !== undefined) {
            await database.runAsync('UPDATE dishes SET image = ? WHERE id = ?', [storedDishImage(dish.image), id]);
        }
        if (dish.pendingImage !== undefined) {
            await database.runAsync('UPDATE dishes SET pending_image = ? WHERE id = ?', [storedDishImage(dish.pendingImage), id]);
        }
        // The same for the meal it is filed under (#341).
        if (dish.mealKind !== undefined) {
            await database.runAsync('UPDATE dishes SET meal_kind = ? WHERE id = ?', [readDishMealKind(dish.mealKind), id]);
        }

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
 * Recalculates the stored totals of every dish that uses an ingredient, after that ingredient's
 * values changed. Without this a dish keeps the calories it had when it was last saved.
 * @param ingredientId - The ingredient whose values changed
 * @returns True if every affected dish was updated, false on error
 */
export const refreshDishTotalsForIngredientInDB = async (ingredientId: number): Promise<boolean> => {
    try {
        const database = await getDatabase();
        const affectedDishes = await database.getAllAsync<{ dish_id: number }>(
            'SELECT DISTINCT dish_id FROM dish_ingredients WHERE ingredient_id = ?',
            [ingredientId],
        );

        for (const { dish_id: dishId } of affectedDishes) {
            const lineRows = await database.getAllAsync<DishIngredientRow>(
                'SELECT * FROM dish_ingredients WHERE dish_id = ?',
                [dishId],
            );
            const lines = lineRows.map(toDishIngredient);
            const { totalCalories, totalProtein, totalCarbs, totalFat, totalPrice } = await computeDishTotals(lines);

            await database.runAsync(
                `UPDATE dishes SET total_calories = ?, total_protein = ?, total_carbs = ?, total_fat = ?,
                 total_price = ?, updated_at = ? WHERE id = ?`,
                [totalCalories, totalProtein, totalCarbs, totalFat, totalPrice, new Date().toISOString(), dishId],
            );
        }
        return true;
    } catch (error) {
        logger.error('Error refreshing dish totals:', error);
        return false;
    }
};

/**
 * Deletes a dish and its ingredient associations from the database.
 * @param id - The dish ID to delete
 * @returns True if deleted successfully, false on error
 */
export const deleteDishFromDB = async (id: number): Promise<boolean> => {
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
