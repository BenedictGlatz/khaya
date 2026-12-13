/**
 * The planner's meal slots: the three main meals, and numbered snacks
 * ('snack1', 'snack2', …) the user adds and removes per day.
 */
import { MEAL_SLOT_COLORS, SNACK_COLORS } from '@theme/colors';
import { MEAL_SLOT_ORDER } from '@core/constants';
import type { MainMealSlot } from '@core/constants';
import type { DayMealPlan, MealSlot } from '@core/storage/types';

const SNACK_PREFIX = 'snack';

/** A slot as the planner shows it. */
export interface PlannerSlot {
    key: MealSlot;
    /** The snack's number, or null for a main meal. */
    snackNumber: number | null;
    color: string;
}

/** Snacks a day shows when nothing else is known about it. */
export const DEFAULT_SNACK_KEYS: readonly MealSlot[] = Object.freeze(['snack1', 'snack2']);

/**
 * Whether a slot is a snack.
 * @param key - Slot key
 * @returns True for 'snack1', 'snack2', …
 */
export const isSnackSlot = (key: MealSlot): boolean => key.startsWith(SNACK_PREFIX);

/**
 * A snack slot's number.
 * @param key - Slot key such as 'snack3'
 * @returns The number, or 0 when the key carries none
 */
export const snackNumber = (key: MealSlot): number => parseInt(key.slice(SNACK_PREFIX.length), 10) || 0;

/**
 * Whether a slot is one of the three main meals.
 * @param key - Slot key
 * @returns True for breakfast, lunch and dinner
 */
export const isMainMealSlot = (key: MealSlot): key is MainMealSlot =>
    (MEAL_SLOT_ORDER as readonly string[]).includes(key);

/**
 * Describes a slot for display.
 * @param key - Slot key
 * @returns Its snack number, if any, and its checkbox color
 */
export const toPlannerSlot = (key: MealSlot): PlannerSlot => {
    if (isMainMealSlot(key)) {
        return { key, snackNumber: null, color: MEAL_SLOT_COLORS[key] };
    }
    const number = snackNumber(key);
    const color = SNACK_COLORS[Math.max(0, number - 1) % SNACK_COLORS.length] ?? SNACK_COLORS[0] ?? MEAL_SLOT_COLORS.breakfast;
    return { key, snackNumber: number, color };
};

/**
 * Sorts snack keys by their number, without duplicates.
 * @param keys - Snack keys in any order
 * @returns A new, sorted array
 */
export const sortSnackKeys = (keys: readonly MealSlot[]): MealSlot[] =>
    [...new Set(keys)].sort((a, b) => snackNumber(a) - snackNumber(b));

/**
 * The snack slots a day shows: the ones stored for it, plus any snack that
 * holds meals (in case the stored list was lost), or the two default snacks
 * when the day has neither.
 * @param storedKeys - Snack keys saved for the day
 * @param plan - The day's meals by slot
 * @returns Snack keys, sorted by number
 */
export const snackKeysForDay = (storedKeys: readonly MealSlot[], plan: DayMealPlan): MealSlot[] => {
    const plannedSnacks = Object.keys(plan).filter(key => isSnackSlot(key) && (plan[key]?.length ?? 0) > 0);
    const keys = sortSnackKeys([...storedKeys.filter(isSnackSlot), ...plannedSnacks]);
    return keys.length > 0 ? keys : [...DEFAULT_SNACK_KEYS];
};

/**
 * The key for one more snack: one past the highest number in use.
 * @param keys - The snack keys in use
 * @returns For example 'snack3' after 'snack1' and 'snack2'
 */
export const nextSnackKey = (keys: readonly MealSlot[]): MealSlot => {
    const highest = keys.reduce((max, key) => Math.max(max, snackNumber(key)), 0);
    return `${SNACK_PREFIX}${highest + 1}`;
};
