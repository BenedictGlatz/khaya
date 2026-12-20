import {
    loadAllIngredientsFromDB,
    loadAppSettingFromDB,
    saveAppSettingToDB,
    updateIngredientInDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import { createLogger } from '@core/logger';
import type { SectionNames } from '../types';
import { moveSectionKey } from './sectionOrder';

const logger = createLogger('Storage:preferences');

// ==================== TAB ORDER ====================

const TAB_ORDER_SETTING_KEY = 'tab_order';

// ==================== NOTES FOR CLAUDE ====================

// Synced as '@fit_fuel_setting_claude_notes' on the web; the MCP server reads the same record.
const CLAUDE_NOTES_SETTING_KEY = 'claude_notes';

/**
 * Load the user's notes for Claude: planning preferences in their own words.
 * @returns The notes, or an empty text when there are none
 */
export const loadClaudeNotes = async (): Promise<string> => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB<unknown>(CLAUDE_NOTES_SETTING_KEY);
        return typeof stored === 'string' ? stored : '';
    } catch (error) {
        logger.error('Error loading the notes for Claude:', error);
        return '';
    }
};

/**
 * Save the user's notes for Claude.
 * @param notes - The notes, as typed
 * @returns Success status
 */
export const saveClaudeNotes = async (notes: string): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(CLAUDE_NOTES_SETTING_KEY, notes);
    } catch (error) {
        logger.error('Error saving the notes for Claude:', error);
        return false;
    }
};

// ==================== ACCENT COLOUR ====================

// Synced as '@fit_fuel_setting_accent_hue' on the web, so every device shows the same accent (#256).
const ACCENT_HUE_SETTING_KEY = 'accent_hue';

/**
 * Load the hue of the accent colour the user picked.
 * @returns The hue (0–359), or null for the default accent
 */
export const loadAccentHue = async (): Promise<number | null> => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB<unknown>(ACCENT_HUE_SETTING_KEY);
        return typeof stored === 'number' && Number.isFinite(stored) ? stored : null;
    } catch (error) {
        logger.error('Error loading the accent colour:', error);
        return null;
    }
};

/**
 * Save the hue of the accent colour, or null to go back to the default accent.
 * @param hue - The hue (0–359), or null
 * @returns Success status
 */
export const saveAccentHue = async (hue: number | null): Promise<boolean> => {
    try {
        await ensureDbInitialized();
        return await saveAppSettingToDB(ACCENT_HUE_SETTING_KEY, hue);
    } catch (error) {
        logger.error('Error saving the accent colour:', error);
        return false;
    }
};

// ==================== SECTION NAMES ====================

const SECTION_NAMES_SETTING_KEY = 'section_names';

// Default labels — only 5 to start with; users can add more
const DEFAULT_SECTION_NAMES: Readonly<SectionNames> = {
    '1': 'Section 1', '2': 'Section 2', '3': 'Section 3',
    '4': 'Section 4', '5': 'Section 5',
};

/**
 * Load section names from the database with defaults.
 * @returns Section name map keyed by section number
 */
export const loadSectionNames = async (): Promise<SectionNames> => {
    try {
        await ensureDbInitialized();
        const stored = await loadAppSettingFromDB<SectionNames>(SECTION_NAMES_SETTING_KEY);
        return stored || { ...DEFAULT_SECTION_NAMES };
    } catch {
        return { ...DEFAULT_SECTION_NAMES };
    }
};

/**
 * Save section names to the database.
 * @param names - Section name map keyed by section number
 * @returns Success status
 */
export const saveSectionNames = async (names: SectionNames): Promise<boolean> => {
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
 * @param deletedKey - The section key to delete
 * @returns The renumbered section names, or null if the operation failed
 */
export const deleteSection = async (deletedKey: string): Promise<SectionNames | null> => {
    try {
        const names = await loadSectionNames();
        const sortedKeys = Object.keys(names).sort((a, b) => Number(a) - Number(b));

        // Build new names map, skipping the deleted key and renumbering
        const newNames: SectionNames = {};
        let newIndex = 1;
        for (const key of sortedKeys) {
            if (key === deletedKey) continue;
            newNames[String(newIndex)] = names[key] ?? '';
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
 * Moves a store section to another place in the order. Sections are shown by
 * number, so the sections are numbered 1, 2, 3, … in their new order, and every
 * ingredient filed under a renumbered section follows it.
 * @param fromKey - The number of the section to move
 * @param toIndex - Its new place, counted from 0
 * @returns The renumbered section names, or null if the operation failed
 */
export const moveSection = async (fromKey: string, toIndex: number): Promise<SectionNames | null> => {
    try {
        const { names, renumbered } = moveSectionKey(await loadSectionNames(), fromKey, toIndex);
        if (renumbered.size === 0) return names;
        await saveSectionNames(names);

        await ensureDbInitialized();
        for (const ingredient of await loadAllIngredientsFromDB()) {
            const newKey = ingredient.storeSection ? renumbered.get(ingredient.storeSection) : undefined;
            if (newKey) await updateIngredientInDB(ingredient.id, { ...ingredient, storeSection: newKey });
        }
        return names;
    } catch (error) {
        logger.error('Error moving section:', error);
        return null;
    }
};

/**
 * Save custom tab order to the database.
 * @param tabOrder - Array of tab identifiers in display order
 * @returns Success status
 */
export const saveTabOrder = async (tabOrder: string[]): Promise<boolean> => {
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
 * @returns Tab order array or null
 */
export const loadTabOrder = async (): Promise<string[] | null> => {
    try {
        await ensureDbInitialized();
        return await loadAppSettingFromDB<string[]>(TAB_ORDER_SETTING_KEY);
    } catch (error) {
        logger.error('Error loading tab order:', error);
        return null;
    }
};
