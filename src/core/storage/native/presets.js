import { getDatabase } from './connection';
import { createLogger } from '@core/logger';

const logger = createLogger('DB:presets');

// ==================== WEEK PRESETS ====================

/**
 * Saves a new week preset with its day/slot/dish assignments.
 * @param {object} preset - Preset data with name and days object
 * @returns {Promise<{success: boolean, id?: string, error?: Error}>} Result with success flag and generated ID
 */
export const saveWeekPresetToDB = async (preset) => {
    try {
        const database = await getDatabase();
        const id = Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9);
        const createdAt = new Date().toISOString();

        await database.runAsync(
            'INSERT INTO week_presets (id, name, created_at) VALUES (?, ?, ?)',
            [id, preset.name, createdAt],
        );

        // Insert all day/slot/dish entries
        for (const [dayIndex, slots] of Object.entries(preset.days || {})) {
            for (const [mealSlot, dishIds] of Object.entries(slots)) {
                const ids = Array.isArray(dishIds) ? dishIds : [dishIds];
                for (const dishId of ids) {
                    await database.runAsync(
                        'INSERT INTO week_preset_days (preset_id, day_index, meal_slot, dish_id) VALUES (?, ?, ?, ?)',
                        [id, parseInt(dayIndex), mealSlot, dishId],
                    );
                }
            }
        }

        return { success: true, id };
    } catch (error) {
        logger.error('Error saving week preset:', error);
        return { success: false, error };
    }
};

/**
 * Loads all week presets with their day/slot/dish assignments.
 * @returns {Promise<Array>} Array of preset objects
 */
export const loadAllWeekPresetsFromDB = async () => {
    try {
        const database = await getDatabase();
        const presets = await database.getAllAsync('SELECT * FROM week_presets ORDER BY created_at DESC');
        const allDays = await database.getAllAsync('SELECT * FROM week_preset_days ORDER BY preset_id, day_index, meal_slot');

        // Group days by preset_id
        const daysByPreset = {};
        for (const row of allDays) {
            if (!daysByPreset[row.preset_id]) daysByPreset[row.preset_id] = {};
            const dayKey = String(row.day_index);
            if (!daysByPreset[row.preset_id][dayKey]) daysByPreset[row.preset_id][dayKey] = {};
            if (!daysByPreset[row.preset_id][dayKey][row.meal_slot]) {
                daysByPreset[row.preset_id][dayKey][row.meal_slot] = [];
            }
            daysByPreset[row.preset_id][dayKey][row.meal_slot].push(row.dish_id);
        }

        return presets.map(p => ({
            id: p.id,
            name: p.name,
            createdAt: p.created_at,
            days: daysByPreset[p.id] || {},
        }));
    } catch (error) {
        logger.error('Error loading week presets:', error);
        return [];
    }
};

/**
 * Deletes a week preset and its associated day entries.
 * @param {string} id - The preset ID to delete
 * @returns {Promise<boolean>} True if deleted successfully, false on error
 */
export const deleteWeekPresetFromDB = async (id) => {
    try {
        const database = await getDatabase();
        await database.runAsync('DELETE FROM week_preset_days WHERE preset_id = ?', [id]);
        await database.runAsync('DELETE FROM week_presets WHERE id = ?', [id]);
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
        const database = await getDatabase();
        const result = {};
        for (let dayIndex = 0; dayIndex < dates.length; dayIndex++) {
            const dateStr = dates[dayIndex];
            const rows = await database.getAllAsync(
                'SELECT meal_slot, dish_id FROM meal_plans WHERE date = ?',
                [dateStr],
            );
            if (rows.length > 0) {
                const slots = {};
                for (const row of rows) {
                    if (!slots[row.meal_slot]) slots[row.meal_slot] = [];
                    slots[row.meal_slot].push(row.dish_id);
                }
                result[String(dayIndex)] = slots;
            }
        }
        return result;
    } catch (error) {
        logger.error('Error extracting week meal data:', error);
        return {};
    }
};
