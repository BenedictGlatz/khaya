import { getDatabase } from './connection';
import { createLogger } from '@core/logger';
import type { ISODate, SaveResult, WeekPreset, WeekPresetDays, WeekPresetInput } from '../types';

const logger = createLogger('DB:presets');

// ==================== WEEK PRESETS ====================

/**
 * Saves a new week preset with its day/slot/dish assignments.
 * @param preset - Preset data with name and days object
 * @returns Result with success flag and generated ID
 */
export const saveWeekPresetToDB = async (preset: WeekPresetInput): Promise<SaveResult<string>> => {
    try {
        const database = await getDatabase();
        const id = Date.now().toString() + '_' + Math.random().toString(36).slice(2, 11);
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
                        [id, parseInt(dayIndex, 10), mealSlot, dishId],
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
 * @returns Array of preset objects
 */
export const loadAllWeekPresetsFromDB = async (): Promise<WeekPreset[]> => {
    try {
        const database = await getDatabase();
        const presets = await database.getAllAsync<{ id: string; name: string; created_at: string }>(
            'SELECT * FROM week_presets ORDER BY created_at DESC',
        );
        const allDays = await database.getAllAsync<{ preset_id: string; day_index: number; meal_slot: string; dish_id: number }>(
            'SELECT * FROM week_preset_days ORDER BY preset_id, day_index, meal_slot',
        );

        // Group days by preset_id
        const daysByPreset: Record<string, WeekPresetDays> = {};
        for (const row of allDays) {
            const days = (daysByPreset[row.preset_id] ??= {});
            const slots = (days[String(row.day_index)] ??= {});
            (slots[row.meal_slot] ??= []).push(row.dish_id);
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
 * @param id - The preset ID to delete
 * @returns True if deleted successfully, false on error
 */
export const deleteWeekPresetFromDB = async (id: string): Promise<boolean> => {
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
 * @param dates - Array of date strings representing the week
 * @returns Object mapping day index strings to slot/dish data
 */
export const getWeekMealDataFromDB = async (dates: ISODate[]): Promise<WeekPresetDays> => {
    try {
        const database = await getDatabase();
        const result: WeekPresetDays = {};
        for (const [dayIndex, dateStr] of dates.entries()) {
            const rows = await database.getAllAsync<{ meal_slot: string; dish_id: number }>(
                // One-off meals have no dish to keep in a preset.
                'SELECT meal_slot, dish_id FROM meal_plans WHERE date = ? AND dish_id IS NOT NULL',
                [dateStr],
            );
            if (rows.length > 0) {
                const slots: Record<string, number[]> = {};
                for (const row of rows) {
                    (slots[row.meal_slot] ??= []).push(row.dish_id);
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
