import { getDatabase, resetDatabaseConnection } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:cart');

// ==================== SHOPPING CART HELPERS ====================

/**
 * Get raw meal plan dish IDs for a date range (no dish join).
 * @param {string} startDate - Start date (YYYY-MM-DD), inclusive
 * @param {string} endDate - End date (YYYY-MM-DD), inclusive
 * @returns {Promise<Array<number>>} Array of dish ID values
 */
export const getRawMealPlansForRangeFromDB = async (startDate, endDate) => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync(
            'SELECT dish_id FROM meal_plans WHERE date >= ? AND date <= ?',
            [startDate, endDate],
        );
        return rows.map(row => row.dish_id).filter(id => id != null);
    } catch (error) {
        logger.error('Error getting raw meal plans for range:', error);
        // Retry once with a fresh connection (handles stale NativeStatement handles)
        try {
            resetDatabaseConnection();
            const database = await getDatabase();
            const rows = await database.getAllAsync(
                'SELECT dish_id FROM meal_plans WHERE date >= ? AND date <= ?',
                [startDate, endDate],
            );
            return rows.map(row => row.dish_id).filter(id => id != null);
        } catch (retryError) {
            logger.error('Retry also failed for getRawMealPlansForRange:', retryError);
            return [];
        }
    }
};

/**
 * Bulk-updates gramsInStock for multiple ingredients.
 * @param {Array<{id: number, gramsInStock: number}>} updates - Array of ingredient stock updates
 * @returns {Promise<boolean>} True if all updates succeeded, false on error
 */
export const bulkUpdateIngredientStockInDB = async (updates) => {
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
