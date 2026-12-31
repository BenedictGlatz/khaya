/**
 * Storage keys and initialisation for the web implementation.
 *
 * expo-sqlite has no web build, so the web platform backs the same API with
 * key-value entries (entryStore). There are no joins here: what native does in
 * one SQL statement, this does by loading a collection and filtering it.
 */
import { createLogger } from '@core/logger';
import entryStore from '../entryStore';
import type { EatenMeal } from '@core/calculations';
import type { ISODate, MealSlot, MealTuning, OneOffMeal } from '../types';

const logger = createLogger('DatabaseWeb');

export const STORAGE_KEYS = {
    USER_PROFILE: '@fit_fuel_user_profile',
    WEIGHT_HISTORY: '@fit_fuel_weight_history',
    WEIGHT_DELETIONS: '@fit_fuel_weight_deletions',
    DAILY_DATA: '@fit_fuel_daily_data',
    DAY_TARGETS: '@fit_fuel_day_targets',
    INGREDIENTS: '@fit_fuel_ingredients',
    DISHES: '@fit_fuel_dishes',
    MEAL_PLANS: '@fit_fuel_meal_plans',
    WEEK_PRESETS: '@fit_fuel_week_presets',
    TRAINING_SPLITS: '@fit_fuel_training_splits',
    EXERCISES: '@fit_fuel_exercises',
    WORKOUTS: '@fit_fuel_workouts',
    TREE_PLANTINGS: '@fit_fuel_tree_plantings',
    TREE_WATERINGS: '@fit_fuel_tree_waterings',
    TREE_POINTS: '@fit_fuel_tree_points',
} as const;

/**
 * The id for a new ingredient or dish. The current time in milliseconds, as
 * before, but always above every stored id: several saves within the same
 * millisecond (the sample data does that) would otherwise share one id.
 * @param stored - The entries already stored
 * @param now - The current time in milliseconds
 * @returns An id no stored entry has
 */
export const nextId = (stored: readonly { id: number }[], now: number): number => {
    let highest = 0;
    for (const entry of stored) {
        if (entry.id > highest) highest = entry.id;
    }
    return Math.max(now, highest + 1);
};

/**
 * A meal plan entry as the web backend stores it: a dish, or a one-off meal
 * with no dish (ADR 0019). The format is shared with the sync records and the
 * MCP server, so fields are only ever added.
 */
export interface StoredMealPlanEntry {
    entryId: string;
    /** Absent for a one-off meal. */
    dishId?: number;
    servingsEaten?: number;
    consumedAt?: string | null;
    tuning?: MealTuning;
    oneOff?: OneOffMeal;
    /** What the dish was when the meal was ticked off (ADR 0055). */
    eaten?: EatenMeal;
    /** Cooked on its own day, not from the day before's meal prep (ADR 0023). */
    freshlyCooked?: true;
}

/**
 * What a slot may hold in storage. Current data is an array of entries; data
 * from before multiple dishes per slot holds a bare dish id, or an array of them.
 */
export type StoredSlot = StoredMealPlanEntry | number | Array<StoredMealPlanEntry | number>;

/** The whole stored meal plan: date → slot → entries. */
export type StoredMealPlans = Record<ISODate, Record<MealSlot, StoredSlot>>;

/**
 * Read a slot as a list, whatever format it was stored in.
 * @param slot - The stored slot value
 * @returns The slot's items as an array
 */
export const slotItems = (slot: StoredSlot): Array<StoredMealPlanEntry | number> =>
    (Array.isArray(slot) ? slot : [slot]);

/**
 * Initializes the web database by reading its entries.
 * @returns True once they are read; fails when the browser's storage does not open
 */
export const initDatabase = async (): Promise<boolean> => {
    const keys = await entryStore.getAllKeys();
    logger.info(`Web storage open with ${keys.length} entries`);
    return true;
};
