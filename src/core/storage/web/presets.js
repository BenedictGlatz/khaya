import AsyncStorage from '@react-native-async-storage/async-storage';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:presets');

// ==================== WEEK PRESETS ====================

/**
 * Saves a new week preset with its day/slot/dish assignments.
 * @param {object} preset - Preset data with name and days object
 * @returns {Promise<{success: boolean, id?: string, error?: Error}>} Result with success flag and generated ID
 */
export const saveWeekPresetToDB = async (preset) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        const presets = json ? JSON.parse(json) : [];

        const newPreset = {
            id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
            name: preset.name,
            days: preset.days,
            createdAt: new Date().toISOString(),
        };

        presets.push(newPreset);
        await AsyncStorage.setItem(STORAGE_KEYS.WEEK_PRESETS, JSON.stringify(presets));
        return { success: true, id: newPreset.id };
    } catch (error) {
        logger.error('Error saving week preset:', error);
        return { success: false, error };
    }
};

/**
 * Loads all saved week presets.
 * @returns {Promise<Array>} Array of preset objects
 */
export const loadAllWeekPresetsFromDB = async () => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        return json ? JSON.parse(json) : [];
    } catch (error) {
        logger.error('Error loading week presets:', error);
        return [];
    }
};

/**
 * Deletes a week preset by ID.
 * @param {string} id - The preset ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteWeekPresetFromDB = async (id) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        if (!json) return true;

        const presets = JSON.parse(json);
        const filtered = presets.filter(p => p.id !== id);
        await AsyncStorage.setItem(STORAGE_KEYS.WEEK_PRESETS, JSON.stringify(filtered));
        return true;
    } catch (error) {
        logger.error('Error deleting week preset:', error);
        return false;
    }
};

/**
 * Extracts meal plan data for a list of dates, indexed by day position.
 * @param {Array<string>} dates - Array of date strings representing the week
 * @returns {Promise<object>} Object mapping day index strings to slot/dish data
 */
export const getWeekMealDataFromDB = async (dates) => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const plans = json ? JSON.parse(json) : {};
        const result = {};

        dates.forEach((dateStr, dayIndex) => {
            const dayPlan = plans[dateStr] || {};
            const slots = {};

            for (const [slot, entries] of Object.entries(dayPlan)) {
                const entriesArray = Array.isArray(entries) ? entries : [entries];
                const dishIds = entriesArray
                    .map(e => (typeof e === 'object' ? e.dishId : e))
                    .filter(Boolean);
                if (dishIds.length > 0) {
                    slots[slot] = dishIds;
                }
            }

            if (Object.keys(slots).length > 0) {
                result[String(dayIndex)] = slots;
            }
        });

        return result;
    } catch (error) {
        logger.error('Error extracting week meal data:', error);
        return {};
    }
};
