import { getDatabase, resetDatabaseConnection } from './connection';
import { createLogger } from '@core/logger';
import { toPlannedDishPortions } from '@core/calculations';
import type { ISODate, MealTuning, PlannedDishUse, StockUpdate } from '../types';

const logger = createLogger('DB:cart');

// ==================== SHOPPING CART HELPERS ====================

/**
 * The dishes planned in a date range, with their portions and tuning, read from the database.
 * One-off meals have no dish and are left out.
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns One item per planned dish
 */
const readPlannedDishes = async (startDate: ISODate, endDate: ISODate): Promise<PlannedDishUse[]> => {
    const database = await getDatabase();
    const rows = await database.getAllAsync<{ id: number; dish_id: number; servings_eaten: number }>(
        'SELECT id, dish_id, servings_eaten FROM meal_plans WHERE date >= ? AND date <= ? AND dish_id IS NOT NULL',
        [startDate, endDate],
    );
    const tuningRows = await database.getAllAsync<{ meal_plan_id: number; ingredient_id: number; grams: number }>(
        `SELECT t.meal_plan_id, t.ingredient_id, t.grams FROM meal_plan_tuning t
         JOIN meal_plans mp ON mp.id = t.meal_plan_id
         WHERE mp.date >= ? AND mp.date <= ?`,
        [startDate, endDate],
    );
    const tunings = new Map<number, MealTuning>();
    for (const row of tuningRows) {
        const tuning = tunings.get(row.meal_plan_id) ?? {};
        tuning[String(row.ingredient_id)] = row.grams;
        tunings.set(row.meal_plan_id, tuning);
    }
    return rows.map(row => toPlannedDishPortions(row.dish_id, row.servings_eaten, tunings.get(row.id)));
};

/**
 * The dishes planned in a date range, with their tuning, for the shopping list.
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns One item per planned dish; a dish planned twice appears twice
 */
export const getRawMealPlansForRangeFromDB = async (startDate: ISODate, endDate: ISODate): Promise<PlannedDishUse[]> => {
    try {
        return await readPlannedDishes(startDate, endDate);
    } catch (error) {
        logger.error('Error getting raw meal plans for range:', error);
        // Retry once with a fresh connection (handles stale NativeStatement handles)
        try {
            resetDatabaseConnection();
            return await readPlannedDishes(startDate, endDate);
        } catch (retryError) {
            logger.error('Retry also failed for getRawMealPlansForRange:', retryError);
            return [];
        }
    }
};

/**
 * Bulk-updates gramsInStock for multiple ingredients.
 * @param updates - Array of ingredient stock updates
 * @returns True if all updates succeeded, false on error
 */
export const bulkUpdateIngredientStockInDB = async (updates: StockUpdate[]): Promise<boolean> => {
    try {
        const database = await getDatabase();
        for (const { id, gramsInStock } of updates) {
            await database.runAsync(
                'UPDATE ingredients SET grams_in_stock = ?, updated_at = ? WHERE id = ?',
                [gramsInStock, new Date().toISOString(), id],
            );
        }
        return true;
    } catch (error) {
        logger.error('Error bulk updating ingredient stock:', error);
        return false;
    }
};
