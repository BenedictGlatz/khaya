import AsyncStorage from '@react-native-async-storage/async-storage';
import { toPresetMeal } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS, slotItems } from './keys';
import type { StoredMealPlans } from './keys';
import type { ISODate, PresetMeal, SaveResult, WeekPreset, WeekPresetDays, WeekPresetInput } from '../types';

const logger = createLogger('WebDB:presets');

/**
 * Normalise preset days so every slot holds a list of meals, as native stores them.
 * @param days - Days as passed in; a slot may hold a single id
 * @returns Days with every slot as an array
 */
const toPresetDays = (days: WeekPresetInput['days']): WeekPresetDays => {
    const result: WeekPresetDays = {};
    for (const [dayIndex, slots] of Object.entries(days || {})) {
        const daySlots: Record<string, PresetMeal[]> = {};
        for (const [slot, meals] of Object.entries(slots)) {
            daySlots[slot] = Array.isArray(meals) ? meals : [meals];
        }
        result[dayIndex] = daySlots;
    }
    return result;
};

// ==================== WEEK PRESETS ====================

/**
 * Saves a new week preset with its day/slot/dish assignments.
 * @param preset - Preset data with name and days object
 * @returns Result with success flag and generated ID
 */
export const saveWeekPresetToDB = async (preset: WeekPresetInput): Promise<SaveResult<string>> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        const presets: WeekPreset[] = json ? JSON.parse(json) : [];

        const newPreset: WeekPreset = {
            id: Date.now().toString() + '_' + Math.random().toString(36).slice(2, 11),
            name: preset.name,
            days: toPresetDays(preset.days),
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
 * @returns Array of preset objects
 */
export const loadAllWeekPresetsFromDB = async (): Promise<WeekPreset[]> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        return json ? (JSON.parse(json) as WeekPreset[]) : [];
    } catch (error) {
        logger.error('Error loading week presets:', error);
        return [];
    }
};

/**
 * Deletes a week preset by ID.
 * @param id - The preset ID to delete
 * @returns True if deleted successfully, false on error
 */
export const deleteWeekPresetFromDB = async (id: string): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.WEEK_PRESETS);
        if (!json) return true;

        const presets = JSON.parse(json) as WeekPreset[];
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
 * @param dates - Array of date strings representing the week
 * @returns Day index → slot → meals, each as a preset keeps it
 */
export const getWeekMealDataFromDB = async (dates: ISODate[]): Promise<WeekPresetDays> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        const plans: StoredMealPlans = json ? JSON.parse(json) : {};
        const result: WeekPresetDays = {};

        dates.forEach((dateStr, dayIndex) => {
            const dayPlan = plans[dateStr] || {};
            const slots: Record<string, PresetMeal[]> = {};

            for (const [slot, entries] of Object.entries(dayPlan)) {
                // Each meal with its portions, tuning or one-off values (ADR 0019).
                const meals: PresetMeal[] = [];
                for (const entry of slotItems(entries)) {
                    const meal = typeof entry === 'object' ? toPresetMeal(entry) : toPresetMeal({ dishId: entry });
                    if (meal !== null) meals.push(meal);
                }
                if (meals.length > 0) {
                    slots[slot] = meals;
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
