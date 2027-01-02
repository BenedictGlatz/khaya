import {
    clearAllDataFromDB,
    resetDataInDB,
    exportAllDataFromDB,
    importAllDataToDB,
    applyDataEntriesToDB,
    getDatabaseStats,
} from '../database';
import { clearAiConversation } from './aiConversation';
import { clearAiSettings } from './aiSettings';
import { clearAiSpending } from './aiSpending';
import { ensureDbInitialized } from './ensureDb';
import type { BackupContents, DataEntryChanges, DataReset, DatabaseStats } from '../types';

// ==================== UTILITY ====================

/**
 * Clear all data from the database (for testing/reset).
 * @returns Clear result
 */
export const clearAllData = async (): Promise<boolean> => {
    await ensureDbInitialized();
    // The API keys, what they cost and what was said go too, though they are kept apart from the data (ADR 0087, 0095).
    const keysAreGone = await clearAiSettings();
    const spendingIsGone = await clearAiSpending();
    const conversationIsGone = await clearAiConversation();
    return (await clearAllDataFromDB()) && keysAreGone && spendingIsGone && conversationIsGone;
};

/**
 * Delete one part of the data, and what is built on it (see {@link DataReset}).
 * @param part - Which part to reset
 * @returns True if reset, false on error
 */
export const resetData = async (part: DataReset): Promise<boolean> => {
    await ensureDbInitialized();
    return resetDataInDB(part);
};

/**
 * Read every piece of user data, as this platform stores it, for a backup.
 * @returns The data, or null when it could not be read
 */
export const exportAllData = async (): Promise<BackupContents | null> => {
    await ensureDbInitialized();
    return exportAllDataFromDB();
};

/**
 * Replace all user data with a backup's.
 * @param contents - The data of a backup made on this platform
 * @returns True if restored, false when nothing was changed
 */
export const importAllData = async (contents: BackupContents): Promise<boolean> => {
    await ensureDbInitialized();
    return importAllDataToDB(contents);
};

/**
 * Write the cloud sync's changes to single data entries (web only).
 * @param changes - The new text of each changed key, or null to remove it
 * @returns True if written; false on error, and always on iOS and Android
 */
export const applyDataEntries = async (changes: DataEntryChanges): Promise<boolean> => {
    await ensureDbInitialized();
    return applyDataEntriesToDB(changes);
};

/**
 * Get database statistics.
 * @returns Database statistics
 */
export const getStats = async (): Promise<DatabaseStats | null> => {
    await ensureDbInitialized();
    return getDatabaseStats();
};
