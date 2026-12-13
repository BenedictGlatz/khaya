import { getDatabase, resetDatabaseConnection } from './connection';
import { createLogger } from '@core/logger';
import type { ISODate, StockUpdate } from '../types';

const logger = createLogger('DB:cart');

// ==================== SHOPPING CART HELPERS ====================

/**
 * Get raw meal plan dish IDs for a date range (no dish join).
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns Array of dish ID values
 */
export const getRawMealPlansForRangeFromDB = async (startDate: ISODate, endDate: ISODate): Promise<number[]> => {
    try {
        const database = await getDatabase();
        const rows = await database.getAllAsync<{ dish_id: number | null }>(
            'SELECT dish_id FROM meal_plans WHERE date >= ? AND date <= ?',
            [startDate, endDate],
        );
        return rows.map(row => row.dish_id).filter((id): id is number => id != null);
    } catch (error) {
        logger.error('Error getting raw meal plans for range:', error);
        // Retry once with a fresh connection (handles stale NativeStatement handles)
        try {
            resetDatabaseConnection();
            const database = await getDatabase();
            const rows = await database.getAllAsync<{ dish_id: number | null }>(
                'SELECT dish_id FROM meal_plans WHERE date >= ? AND date <= ?',
                [startDate, endDate],
            );
            return rows.map(row => row.dish_id).filter((id): id is number => id != null);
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
