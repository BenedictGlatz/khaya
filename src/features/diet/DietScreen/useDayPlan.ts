import { useCallback, useEffect, useState } from 'react';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import {
    deleteMealPlanItem,
    getMealPlanForDate,
    loadDynamicSlots,
    saveDynamicSlots,
    saveMealPlanItem,
    saveOneOffMeal,
    setMealTuning,
    setMealsConsumed,
    setMealFreshlyCooked,
    updateMealServings,
} from '@core/storage';
import { isSameTuning } from '@core/calculations';
import type { DayMealPlan, ISODate, MealPlanEntry, MealSlot, MealTuning, OneOffMeal } from '@core/storage/types';
import { createLogger } from '@core/logger';
import { addSnackSlot, moveSlot, slotOrderForDay } from '@core/utils/mealSlotOrder';
import { tapFeedback } from '@core/haptics';
import { playChoice, playSound, tickSound } from '@core/sound';

const logger = createLogger('useDayPlan');

/** What {@link useDayPlan} hands the planner. */
export interface DayPlan {
    /** The day's meals by slot. */
    plan: DayMealPlan;
    /** The day's slots, main meals and snacks, in the order the planner shows them (#345). */
    slotOrder: MealSlot[];
    /** Re-reads the day, e.g. after a preset filled the week. */
    reload: () => Promise<void>;
    addDish: (slot: MealSlot, dishId: number) => Promise<void>;
    removeMeal: (slot: MealSlot, entryId: string) => Promise<void>;
    /** Ticks a meal off, or unticks it; the stock of its ingredients follows. */
    toggleEaten: (meal: MealPlanEntry) => Promise<void>;
    /** Ticks every meal of the day off (true) or unticks them all (false). */
    setDayEaten: (eaten: boolean) => Promise<void>;
    /** Ticks or unticks the given meals, wherever they are, then reloads the day. */
    setMealsEaten: (entryIds: readonly string[], eaten: boolean) => Promise<void>;
    /** Stores what the portion dialog set: the portions, and the tuning (null: as in the dish). */
    saveMeal: (meal: MealPlanEntry, servings: number, tuning: MealTuning | null) => Promise<void>;
    /** Marks a meal as cooked on its own day, or takes it from the day before's meal prep again (#241). */
    setFreshlyCooked: (meal: MealPlanEntry, freshlyCooked: boolean) => Promise<void>;
    /** Plans a meal without a dish in a slot. */
    addOneOff: (slot: MealSlot, meal: OneOffMeal) => Promise<void>;
    /** Adds a snack slot after a main meal of each given day: the shown one, or a whole week (#367). */
    addSnack: (dates: readonly ISODate[], after: MealSlot) => Promise<void>;
    /** Moves a slot to another place in the day's order. */
    moveSlot: (fromIndex: number, toIndex: number) => void;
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
    const [slotOrder, setSlotOrder] = useState<MealSlot[]>(() => slotOrderForDay([], {}));

    const reload = useCallback(async (): Promise<void> => {
        const [dayPlan, storedSlots] = await Promise.all([getMealPlanForDate(date), loadDynamicSlots(date)]);
        setPlan(dayPlan);
        setSlotOrder(slotOrderForDay(storedSlots, dayPlan));
    }, [date]);

    // Read the day when it is selected, and again when the planner comes back
    // into focus. The flag drops an answer for a day no longer selected.
    useEffect(() => {
        let isCurrent = true;
        Promise.all([getMealPlanForDate(date), loadDynamicSlots(date)])
            .then(([dayPlan, storedSlots]) => {
                if (!isCurrent) return;
                setPlan(dayPlan);
                setSlotOrder(slotOrderForDay(storedSlots, dayPlan));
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

    // The whole order is stored, main meals too, so a snack keeps its place among them.
    const storeSlotOrder = (order: MealSlot[]): void => {
        setSlotOrder(order);
        saveDynamicSlots(date, order).catch(error => logger.warn('Failed to store the slot order:', error));
    };

    const addDish = async (slot: MealSlot, dishId: number): Promise<void> => {
        await saveMealPlanItem(date, slot, dishId);
        await reload();
    };

    const removeMeal = async (slot: MealSlot, entryId: string): Promise<void> => {
        await deleteMealPlanItem(date, slot, entryId);
        await reload();
    };

    // Heard at once: how far along the shown day is, or a plain tick when other days take part.
    const playTicks = (entryIds: readonly string[], eaten: boolean): void => {
        const meals = Object.values(plan).flat();
        const shownIds = new Set(meals.map(entry => entry.entryId));
        if (!entryIds.every(id => shownIds.has(id))) {
            playSound(eaten ? 'tick' : 'untick');
            return;
        }
        const before = meals.filter(entry => entry.consumedAt).length;
        const after = meals.filter(entry => (entryIds.includes(entry.entryId) ? eaten : entry.consumedAt)).length;
        playChoice(tickSound(before, after, meals.length));
    };

    const toggleEaten = async (meal: MealPlanEntry): Promise<void> => {
        // Felt right away, before the storage round trip.
        tapFeedback();
        playTicks([meal.entryId], !meal.consumedAt);
        await setMealsConsumed([meal.entryId], !meal.consumedAt);
        await reload();
    };

    const setMealsEaten = async (entryIds: readonly string[], eaten: boolean): Promise<void> => {
        tapFeedback();
        playTicks(entryIds, eaten);
        await setMealsConsumed(entryIds, eaten);
        await reload();
    };

    const setDayEaten = (eaten: boolean): Promise<void> => {
        const entryIds = Object.values(plan).flatMap(entries => entries.map(entry => entry.entryId));
        return setMealsEaten(entryIds, eaten);
    };

    const saveMeal = async (meal: MealPlanEntry, servings: number, tuning: MealTuning | null): Promise<void> => {
        if (servings !== meal.servingsEaten) await updateMealServings(meal.entryId, servings);
        // Only a dish can be tuned, and only a change is written.
        if (meal.dishId !== null && !isSameTuning(tuning, meal.tuning)) await setMealTuning(meal.entryId, tuning);
        await reload();
    };

    const setFreshlyCooked = async (meal: MealPlanEntry, freshlyCooked: boolean): Promise<void> => {
        await setMealFreshlyCooked(meal.entryId, freshlyCooked);
        await reload();
    };

    const addOneOff = async (slot: MealSlot, meal: OneOffMeal): Promise<void> => {
        await saveOneOffMeal(date, slot, meal);
        await reload();
    };

    const addSnack = async (dates: readonly ISODate[], after: MealSlot): Promise<void> => {
        for (const day of dates) {
            // The shown day changes on the screen at once.
            if (day === date) {
                storeSlotOrder(addSnackSlot(slotOrder, after));
                continue;
            }
            const [dayPlan, storedSlots] = await Promise.all([getMealPlanForDate(day), loadDynamicSlots(day)]);
            await saveDynamicSlots(day, addSnackSlot(slotOrderForDay(storedSlots, dayPlan), after));
        }
    };

    const moveSlotTo = (fromIndex: number, toIndex: number): void => {
        storeSlotOrder(moveSlot(slotOrder, fromIndex, toIndex));
    };

    const deleteSnack = async (slot: MealSlot): Promise<void> => {
        for (const meal of plan[slot] ?? []) {
            await deleteMealPlanItem(date, slot, meal.entryId);
        }
        storeSlotOrder(slotOrder.filter(key => key !== slot));
        setPlan(await getMealPlanForDate(date));
    };

    return { plan, slotOrder, reload, addDish, removeMeal, toggleEaten, setDayEaten, setMealsEaten, saveMeal, setFreshlyCooked, addOneOff, addSnack, moveSlot: moveSlotTo, deleteSnack };
};
