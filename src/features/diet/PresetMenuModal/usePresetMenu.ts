import { useState } from 'react';
import {
    deleteMealPlanItem,
    deleteWeekPreset,
    getMealPlanForDate,
    getWeekMealData,
    loadAllDishes,
    loadAllWeekPresets,
    saveMealPlanItem,
    saveOneOffMeal,
    saveWeekPreset,
} from '@core/storage';
import { fromPresetMeal } from '@core/calculations';
import type { Dish, ISODate, WeekPreset, WeekPresetDays } from '@core/storage/types';
import { createLogger } from '@core/logger';

const logger = createLogger('usePresetMenu');

/** What {@link usePresetMenu} hands the preset dialog. */
export interface PresetMenu {
    presets: WeekPreset[];
    dishes: Dish[];
    /** True while something is being stored. */
    isBusy: boolean;
    /** Re-reads the presets and dishes. */
    refresh: () => Promise<void>;
    /** Saves the displayed week; 'empty' when nothing is planned in it. */
    saveWeek: (name: string) => Promise<'saved' | 'empty' | 'failed'>;
    /** Saves a preset built from scratch. */
    saveDays: (name: string, days: WeekPresetDays) => Promise<boolean>;
    /** Replaces the planned meals of each day the preset covers with the preset's. */
    applyPreset: (preset: WeekPreset) => Promise<boolean>;
    deletePreset: (preset: WeekPreset) => Promise<void>;
}

/**
 * The storage side of the preset dialog.
 * @param weekDates - The displayed week's days, as 'YYYY-MM-DD'; a preset's day '0' is the first of them
 * @returns The presets, the dishes, and the actions on them
 */
export const usePresetMenu = (weekDates: readonly ISODate[]): PresetMenu => {
    const [presets, setPresets] = useState<WeekPreset[]>([]);
    const [dishes, setDishes] = useState<Dish[]>([]);
    const [isBusy, setIsBusy] = useState(false);

    const refresh = async (): Promise<void> => {
        const [storedPresets, storedDishes] = await Promise.all([loadAllWeekPresets(), loadAllDishes()]);
        setPresets(storedPresets);
        setDishes(storedDishes);
    };

    // Runs a storing action with the busy flag set, logging a failure.
    const whileBusy = async <Result>(action: () => Promise<Result>, onError: Result): Promise<Result> => {
        setIsBusy(true);
        try {
            return await action();
        } catch (error) {
            logger.error('Preset action failed:', error);
            return onError;
        } finally {
            setIsBusy(false);
        }
    };

    const saveWeek = (name: string): Promise<'saved' | 'empty' | 'failed'> => whileBusy(async () => {
        const days = await getWeekMealData([...weekDates]);
        if (Object.keys(days).length === 0) return 'empty';
        await saveWeekPreset({ name, days });
        await refresh();
        return 'saved';
    }, 'failed');

    const saveDays = (name: string, days: WeekPresetDays): Promise<boolean> => whileBusy(async () => {
        await saveWeekPreset({ name, days });
        await refresh();
        return true;
    }, false);

    const applyPreset = (preset: WeekPreset): Promise<boolean> => whileBusy(async () => {
        for (const [dayKey, slots] of Object.entries(preset.days)) {
            const date = weekDates[Number(dayKey)];
            if (!date) continue;

            // Clear the day first, so the preset replaces it rather than adding to it.
            const existing = await getMealPlanForDate(date);
            for (const [slot, meals] of Object.entries(existing)) {
                for (const meal of meals) {
                    await deleteMealPlanItem(date, slot, meal.entryId);
                }
            }
            for (const [slot, presetMeals] of Object.entries(slots)) {
                for (const presetMeal of presetMeals) {
                    // Each meal as it was saved: portions, tuning, or a one-off meal (ADR 0019).
                    const meal = fromPresetMeal(presetMeal);
                    if (meal?.oneOff) await saveOneOffMeal(date, slot, meal.oneOff, meal.servingsEaten);
                    else if (meal?.dishId) await saveMealPlanItem(date, slot, meal.dishId, meal.servingsEaten, meal.tuning);
                }
            }
        }
        return true;
    }, false);

    const deletePreset = async (preset: WeekPreset): Promise<void> => {
        await deleteWeekPreset(preset.id);
        await refresh();
    };

    return { presets, dishes, isBusy, refresh, saveWeek, saveDays, applyPreset, deletePreset };
};
