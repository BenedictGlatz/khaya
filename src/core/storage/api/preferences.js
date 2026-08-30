import {
    loadAllIngredientsFromDB,
    loadAppSettingFromDB,
    saveAppSettingToDB,
    updateIngredientInDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import { createLogger } from '@core/logger';

const logger = createLogger('Storage:preferences');

// ==================== TAB ORDER ====================

const TAB_ORDER_SETTING_KEY = 'tab_order';

// ==================== SECTION NAMES ====================

const SECTION_NAMES_SETTING_KEY = 'section_names';

// Default labels — only 5 to start with; users can add more
const DEFAULT_SECTION_NAMES = {
    '1': 'Section 1', '2': 'Section 2', '3': 'Section 3',
    '4': 'Section 4', '5': 'Section 5',
};

/**
 * Load section names from the database with defaults.
 * @returns {Promise<object>} Section name map keyed by section number
 */
export const loadSectionNames = async () => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB(SECTION_NAMES_SETTING_KEY);
        return stored || { ...DEFAULT_SECTION_NAMES };
    } catch {
        return { ...DEFAULT_SECTION_NAMES };
    }
};

/**
 * Save section names to the database.
 * @param {object} names - Section name map keyed by section number
 * @returns {Promise<boolean>} Success status
 */
export const saveSectionNames = async (names) => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(SECTION_NAMES_SETTING_KEY, names);
    } catch {
        return false;
    }
};

/**
 * Delete a section by key, renumber remaining sections continuously,
 * and update all ingredient storeSection references accordingly.
 * Ingredients in the deleted section → null (no section).
 * Ingredients in higher sections → decremented by 1.
 * @param {string} deletedKey - The section key to delete
 * @returns {Promise<boolean>} Whether the operation succeeded
 */
export const deleteSection = async (deletedKey) => {
    try {
        const names = await loadSectionNames();
        const sortedKeys = Object.keys(names).sort((a, b) => Number(a) - Number(b));

        // Build new names map, skipping the deleted key and renumbering
        const newNames = {};
        let newIndex = 1;
        for (const key of sortedKeys) {
            if (key === deletedKey) continue;
            newNames[String(newIndex)] = names[key];
            newIndex++;
        }
        await saveSectionNames(newNames);

        // Update all ingredients: null out deleted section, renumber higher ones
        await ensureDbInitialized();
        const allIngredients = await loadAllIngredientsFromDB();
        const deletedNum = Number(deletedKey);

        for (const ing of allIngredients) {
            const ingNum = Number(ing.storeSection);
            if (!ing.storeSection || isNaN(ingNum)) continue;

            if (ingNum === deletedNum) {
                // ingredient was in the deleted section → clear it
                await updateIngredientInDB(ing.id, { ...ing, storeSection: null });
            } else if (ingNum > deletedNum) {
                // ingredient was in a higher section → decrement
                await updateIngredientInDB(ing.id, { ...ing, storeSection: String(ingNum - 1) });
            }
        }

        return newNames;
    } catch (error) {
        logger.error('Error deleting section:', error);
        return null;
    }
};

/**
 * Save custom tab order to the database.
 * @param {Array} tabOrder - Array of tab identifiers in display order
 * @returns {Promise<boolean>} Success status
 */
export const saveTabOrder = async (tabOrder) => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(TAB_ORDER_SETTING_KEY, tabOrder);
    } catch (error) {
        logger.error('Error saving tab order:', error);
        return false;
    }
};

/**
 * Load custom tab order from the database.
 * @returns {Promise<Array|null>} Tab order array or null
 */
export const loadTabOrder = async () => {
    try {
        await ensureDbInitialized();
        return await loadAppSettingFromDB(TAB_ORDER_SETTING_KEY);
    } catch (error) {
        logger.error('Error loading tab order:', error);
        return null;
    }
};
