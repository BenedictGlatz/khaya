import { useState, useCallback } from 'react';
import { getDayNutrition, setMealsConsumed } from '@core/storage';
import type { DayNutritionEntry, ISODate } from '@core/storage/types';
import type { Nutrition } from '@core/calculations';
import { MEAL_SLOT_ORDER, SUPPLEMENTS_SLOT } from '@core/constants';
import { createLogger } from '@core/logger';
import { tapFeedback } from '@core/haptics';
import { playChoice, tickSound } from '@core/sound';

const logger = createLogger('TodayNutrition');

const EMPTY_TOTALS: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 };

/** The part of a meal entry the ordering needs. */
type SlottedEntry = { mealSlot: string; consumedAt?: string | null };

// Sort key for a meal slot: named slots follow the order of the day, and any
// other slot (the numbered snacks) sorts after them. The supplements come last.
const slotPosition = (mealSlot: string): number => {
    if (mealSlot === SUPPLEMENTS_SLOT) return MEAL_SLOT_ORDER.length + 1;
    const index = (MEAL_SLOT_ORDER as readonly string[]).indexOf(mealSlot);
    return index === -1 ? MEAL_SLOT_ORDER.length : index;
};

/**
 * Orders a day's entries the way they are eaten.
 * @param entries - Meal entries carrying a mealSlot
 * @returns A new array in meal order
 */
export const sortByMealOrder = <Entry extends SlottedEntry>(entries: readonly Entry[] | null | undefined): Entry[] =>
    [...(entries ?? [])].sort((a, b) => slotPosition(a.mealSlot) - slotPosition(b.mealSlot));

/**
 * The next meal still to be eaten.
 * @param entries - Meal entries for the day
 * @returns The earliest entry not yet checked off, or null when the day is done or empty
 */
export const findNextMeal = <Entry extends SlottedEntry>(entries: readonly Entry[] | null | undefined): Entry | null =>
    sortByMealOrder(entries).find(entry => !entry.consumedAt) ?? null;

/** What {@link useTodayNutrition} hands the dashboard. */
export interface TodayNutrition {
    /** The day's entries in meal order. */
    entries: DayNutritionEntry[];
    planned: Nutrition;
    consumed: Nutrition;
    nextMeal: DayNutritionEntry | null;
    isLoading: boolean;
    reload: () => Promise<void>;
    toggleEntry: (entryId: string) => Promise<void>;
}

/**
 * Loads one day's meals and exposes the check-off action.
 * @param date - The day, as 'YYYY-MM-DD'
 * @returns Entries, planned and consumed totals, the next meal, and actions
 */
export const useTodayNutrition = (date: ISODate): TodayNutrition => {
    const [entries, setEntries] = useState<DayNutritionEntry[]>([]);
    const [planned, setPlanned] = useState<Nutrition>(EMPTY_TOTALS);
    const [consumed, setConsumed] = useState<Nutrition>(EMPTY_TOTALS);
    const [isLoading, setIsLoading] = useState(true);

    const reload = useCallback(async (): Promise<void> => {
        try {
            const day = await getDayNutrition(date);
            setEntries(day.entries ?? []);
            setPlanned(day.planned ?? EMPTY_TOTALS);
            setConsumed(day.consumed ?? EMPTY_TOTALS);
        } catch (error) {
            logger.error('Failed to load today nutrition:', error);
        } finally {
            setIsLoading(false);
        }
    }, [date]);

    const toggleEntry = useCallback(async (entryId: string): Promise<void> => {
        // Felt right away, before the storage round trip.
        tapFeedback();
        const entry = entries.find(candidate => candidate.entryId === entryId);
        if (!entry) return;
        const eatenBefore = entries.filter(candidate => candidate.consumedAt).length;
        playChoice(tickSound(eatenBefore, eatenBefore + (entry.consumedAt ? -1 : 1), entries.length));
        // Ticks it off or unticks it; the stock of its ingredients follows (#245).
        const saved = await setMealsConsumed([entryId], !entry.consumedAt);
        if (!saved) {
            logger.warn('Could not toggle meal entry', entryId);
            return;
        }
        // Re-read rather than patching state, so the totals stay derived from
        // one source instead of being recomputed in two places.
        await reload();
    }, [entries, reload]);

    return {
        entries: sortByMealOrder(entries),
        planned,
        consumed,
        nextMeal: findNextMeal(entries),
        isLoading,
        reload,
        toggleEntry,
    };
};
