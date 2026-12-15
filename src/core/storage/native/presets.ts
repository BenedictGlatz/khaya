import type { SQLiteDatabase } from 'expo-sqlite';
import { toPresetMeal } from '@core/calculations';
import { getDatabase } from './connection';
import { loadPlannedMeals } from './plannedMealRows';
import { createLogger } from '@core/logger';
import type { ISODate, PresetMeal, SaveResult, WeekPreset, WeekPresetDays, WeekPresetInput } from '../types';

const logger = createLogger('DB:presets');

// ==================== WEEK PRESETS ====================

/**
 * Stores one meal of a preset: a plain dish as its id, anything more as
 * meal_json beside it (ADR 0019).
 * @param database - The open database
 * @param presetId - The preset
 * @param dayIndex - Position in the week, 0–6
 * @param mealSlot - The slot
 * @param meal - The meal as the preset keeps it
 */
export const insertPresetMeal = async (
    database: SQLiteDatabase,
    presetId: string,
    dayIndex: number,
    mealSlot: string,
    meal: PresetMeal,
): Promise<void> => {
    const dishId = typeof meal === 'number' ? meal : meal.dishId ?? null;
    const mealJson = typeof meal === 'number' ? null : JSON.stringify(meal);
    await database.runAsync(
        'INSERT INTO week_preset_days (preset_id, day_index, meal_slot, dish_id, meal_json) VALUES (?, ?, ?, ?, ?)',
        [presetId, dayIndex, mealSlot, dishId, mealJson],
    );
};

// A stored row back as a preset meal: its details when it has them, else its dish id.
const toPresetMealOfRow = (row: { dish_id: number | null; meal_json: string | null }): PresetMeal | null => {
    if (row.meal_json) {
        try {
            return JSON.parse(row.meal_json) as PresetMeal;
        } catch {
            return row.dish_id;
        }
    }
    return row.dish_id;
};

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

        // Insert every meal of every day and slot
        for (const [dayIndex, slots] of Object.entries(preset.days || {})) {
            for (const [mealSlot, meals] of Object.entries(slots)) {
                for (const meal of Array.isArray(meals) ? meals : [meals]) {
                    await insertPresetMeal(database, id, parseInt(dayIndex, 10), mealSlot, meal);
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
        const allDays = await database.getAllAsync<{
            preset_id: string; day_index: number; meal_slot: string; dish_id: number | null; meal_json: string | null;
        }>('SELECT * FROM week_preset_days ORDER BY preset_id, day_index, meal_slot, id');

        // Group days by preset_id
        const daysByPreset: Record<string, WeekPresetDays> = {};
        for (const row of allDays) {
            const days = (daysByPreset[row.preset_id] ??= {});
            const slots = (days[String(row.day_index)] ??= {});
            const meal = toPresetMealOfRow(row);
            if (meal !== null) (slots[row.meal_slot] ??= []).push(meal);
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
            // Each meal with its portions, tuning or one-off values (ADR 0019).
            const slots: Record<string, PresetMeal[]> = {};
            for (const { mealSlot, entry } of await loadPlannedMeals(database, 'mp.date = ?', [dateStr])) {
                const meal = toPresetMeal(entry);
                if (meal !== null) (slots[mealSlot] ??= []).push(meal);
            }
            if (Object.keys(slots).length > 0) result[String(dayIndex)] = slots;
        }
        return result;
    } catch (error) {
        logger.error('Error extracting week meal data:', error);
        return {};
    }
};
