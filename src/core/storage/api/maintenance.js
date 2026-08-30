import {
    clearAllDataFromDB,
    getDatabaseStats,
} from '../database';
import { ensureDbInitialized } from './ensureDb';

// ==================== UTILITY ====================

/**
 * Clear all data from the database (for testing/reset).
 * @returns {Promise<*>} Clear result
 */
export const clearAllData = async () => {
    await ensureDbInitialized();
    return clearAllDataFromDB();
};

/**
 * Get database statistics.
 * @returns {Promise<object>} Database statistics
 */
export const getStats = async () => {
    await ensureDbInitialized();
    return getDatabaseStats();
};
