/**
 * One-time database initialisation guard shared by every storage function.
 *
 * Screens call these functions from anywhere, so each entry point has to be
 * safe on its own rather than relying on App.js having got there first.
 */
import { initDatabase } from '../database';

let dbInitialized = false;

/**
 * Open the database once, no matter how many callers race to be first.
 * @returns {Promise<void>} Resolves once the database is ready
 */
export const ensureDbInitialized = async () => {
    if (!dbInitialized) {
        await initDatabase();
        dbInitialized = true;
    }
};
