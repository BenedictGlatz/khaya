import { useCallback, useEffect, useState } from 'react';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import {
    deleteMealPlanItem,
    getMealPlanForDate,
    loadDynamicSlots,
    saveDynamicSlots,
    saveMealPlanItem,
    toggleMealConsumed,
    updateMealServings,
} from '@core/storage';
import type { DayMealPlan, ISODate, MealPlanEntry, MealSlot } from '@core/storage/types';
import { createLogger } from '@core/logger';
import { nextSnackKey, snackKeysForDay } from '@features/diet/mealSlots';
import { nextServingStep } from '@features/diet/plannerTotals';
import { tapFeedback } from '@core/haptics';

const logger = createLogger('useDayPlan');

/** What {@link useDayPlan} hands the planner. */
export interface DayPlan {
    /** The day's meals by slot. */
    plan: DayMealPlan;
    /** The day's snack slots, sorted by number. */
    snackKeys: MealSlot[];
    /** Re-reads the day, e.g. after a preset filled the week. */
    reload: () => Promise<void>;
    addDish: (slot: MealSlot, dishId: number) => Promise<void>;
    removeMeal: (slot: MealSlot, entryId: string) => Promise<void>;
    toggleEaten: (entryId: string) => Promise<void>;
    cycleServings: (meal: MealPlanEntry) => Promise<void>;
    addSnack: () => void;
    /** Removes a snack slot and every meal in it. */
    deleteSnack: (slot: MealSlot) => Promise<void>;
}

/**
 * One day of the planner: its meals and snack slots, and every change to them.
 * Each change is stored first and the day then re-read, so what is shown is
 * always what is stored.
 * @param date - The day, as 'YYYY-MM-DD'
 * @returns The day's plan and the actions on it
 */
export const useDayPlan = (date: ISODate): DayPlan => {
    const [plan, setPlan] = useState<DayMealPlan>({});
    const [snackKeys, setSnackKeys] = useState<MealSlot[]>([]);

    const reload = useCallback(async (): Promise<void> => {
        const [dayPlan, storedSnacks] = await Promise.all([getMealPlanForDate(date), loadDynamicSlots(date)]);
        setPlan(dayPlan);
        setSnackKeys(snackKeysForDay(storedSnacks, dayPlan));
    }, [date]);

    // Read the day when it is selected, and again when the planner comes back
    // into focus. The flag drops an answer for a day no longer selected.
    useEffect(() => {
        let isCurrent = true;
        Promise.all([getMealPlanForDate(date), loadDynamicSlots(date)])
            .then(([dayPlan, storedSnacks]) => {
                if (!isCurrent) return;
                setPlan(dayPlan);
                setSnackKeys(snackKeysForDay(storedSnacks, dayPlan));
            })
            .catch(error => logger.error('Failed to load the day:', error));
        return () => {
            isCurrent = false;
        };
    }, [date]);

    useLoadWhenShown(
        useCallback(() => {
            reload().catch(error => logger.error('Failed to reload the day:', error));
        }, [reload]),
    );

    const storeSnackKeys = (keys: MealSlot[]): void => {
        setSnackKeys(keys);
        saveDynamicSlots(date, keys).catch(error => logger.warn('Failed to store the snack slots:', error));
    };

    const addDish = async (slot: MealSlot, dishId: number): Promise<void> => {
        await saveMealPlanItem(date, slot, dishId);
        await reload();
    };

    const removeMeal = async (slot: MealSlot, entryId: string): Promise<void> => {
        await deleteMealPlanItem(date, slot, entryId);
        await reload();
    };

    const toggleEaten = async (entryId: string): Promise<void> => {
        // Felt right away, before the storage round trip.
        tapFeedback();
        await toggleMealConsumed(entryId);
        await reload();
    };

    const cycleServings = async (meal: MealPlanEntry): Promise<void> => {
        await updateMealServings(meal.entryId, nextServingStep(meal.servingsEaten));
        await reload();
    };

    const addSnack = (): void => {
        storeSnackKeys([...snackKeys, nextSnackKey(snackKeys)]);
    };

    const deleteSnack = async (slot: MealSlot): Promise<void> => {
        for (const meal of plan[slot] ?? []) {
            await deleteMealPlanItem(date, slot, meal.entryId);
        }
        storeSnackKeys(snackKeys.filter(key => key !== slot));
        setPlan(await getMealPlanForDate(date));
    };

    return { plan, snackKeys, reload, addDish, removeMeal, toggleEaten, cycleServings, addSnack, deleteSnack };
};
