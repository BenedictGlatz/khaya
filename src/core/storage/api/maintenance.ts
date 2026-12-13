import {
    clearAllDataFromDB,
    getDatabaseStats,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { DatabaseStats } from '../types';

// ==================== UTILITY ====================

/**
 * Clear all data from the database (for testing/reset).
 * @returns Clear result
 */
export const clearAllData = async (): Promise<boolean> => {
    await ensureDbInitialized();
    return clearAllDataFromDB();
};

/**
 * Get database statistics.
 * @returns Database statistics
 */
export const getStats = async (): Promise<DatabaseStats | null> => {
    await ensureDbInitialized();
    return getDatabaseStats();
};
