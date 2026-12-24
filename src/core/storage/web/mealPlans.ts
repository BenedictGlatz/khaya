import AsyncStorage from '@react-native-async-storage/async-storage';
import { isTuned, normalizeServings, plannedMealNutrition, recordToShow } from '@core/calculations';
import { createLogger } from '@core/logger';
import { STORAGE_KEYS, slotItems } from './keys';
import type { StoredMealPlanEntry, StoredMealPlans } from './keys';
import type {
    DayMealPlan, Dish, ISODate, Ingredient, MealPlanEntry, MealSlot, MealTuning, OneOffMeal, WeekMealPlan,
} from '../types';

const logger = createLogger('WebDB:mealPlans');

// ==================== MEAL PLANS ====================

// A new entry's id: the time, plus a random part so two in one millisecond differ.
const newEntryId = (): string => Date.now().toString() + '_' + Math.random().toString(36).slice(2, 11);

/**
 * Appends an entry to a slot of the stored meal plans.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param entry - The entry to add, without its id
 */
const appendEntry = async (date: ISODate, mealSlot: MealSlot, entry: Omit<StoredMealPlanEntry, 'entryId'>): Promise<void> => {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
    const plans: StoredMealPlans = json ? JSON.parse(json) : {};
    const day = (plans[date] ??= {});
    const stored = day[mealSlot];
    // Older data may hold a bare dish id instead of a list of entries.
    const entries = stored === undefined ? [] : slotItems(stored);
    entries.push({ entryId: newEntryId(), ...entry });
    day[mealSlot] = entries;
    await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
};

/**
 * Turns a stored entry into a planned meal with its nutrition: a dish, tuned or
 * not, or a one-off meal. An eaten one shows what it was when it was eaten
 * (ADR 0055). An entry whose dish was deleted is left out unless it has that record.
 * @param stored - The stored entry, or a bare dish id from older data
 * @param index - Its position in the slot, for the id of older data
 * @param dishes - All dishes
 * @param ingredients - All ingredients, for tuned dishes
 * @returns The planned meal, or null to leave it out
 */
const toMealPlanEntry = (
    stored: StoredMealPlanEntry | number,
    index: number,
    dishes: readonly Dish[],
    ingredients: readonly Ingredient[],
): MealPlanEntry | null => {
    const entry: StoredMealPlanEntry = typeof stored === 'object' ? stored : { entryId: `legacy_${index}`, dishId: stored };
    // Entries written before the portions field default to one.
    const servingsEaten = normalizeServings(entry.servingsEaten);
    const consumedAt = entry.consumedAt || null;

    if (entry.oneOff) {
        return {
            entryId: entry.entryId,
            dishId: null,
            dishName: entry.oneOff.name,
            ...plannedMealNutrition({ servingsEaten, oneOff: entry.oneOff }, undefined, ingredients),
            servings: 1,
            servingsEaten,
            consumedAt,
            oneOff: entry.oneOff,
        };
    }

    const dish = dishes.find(candidate => candidate.id === entry.dishId);
    const eaten = recordToShow(entry.eaten, consumedAt !== null, dish !== undefined);
    if (entry.dishId === undefined || (!dish && !eaten)) return null;
    const tuning = isTuned(entry.tuning) ? entry.tuning : undefined;
    return {
        entryId: entry.entryId,
        dishId: entry.dishId,
        dishName: eaten?.name ?? dish?.name ?? '',
        ...plannedMealNutrition({ servingsEaten, tuning, eaten }, dish, ingredients),
        servings: dish?.servings ?? 1,
        servingsEaten,
        consumedAt,
        ...(tuning ? { tuning } : {}),
        ...(entry.freshlyCooked === true ? { freshlyCooked: true as const } : {}),
    };
};

/**
 * Reads the stored meal plans, dishes and ingredients at once.
 * @returns The three stored lists
 */
export const loadPlansWithDishes = async (): Promise<{ plans: StoredMealPlans; dishes: Dish[]; ingredients: Ingredient[] }> => {
    const [plansJson, dishesJson, ingredientsJson] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS),
        AsyncStorage.getItem(STORAGE_KEYS.DISHES),
        AsyncStorage.getItem(STORAGE_KEYS.INGREDIENTS),
    ]);
    return {
        plans: plansJson ? JSON.parse(plansJson) : {},
        dishes: dishesJson ? JSON.parse(dishesJson) : [],
        ingredients: ingredientsJson ? JSON.parse(ingredientsJson) : [],
    };
};

/**
 * One day's stored slots as planned meals.
 * @param dayPlan - The stored slots of the day
 * @param dishes - All dishes
 * @param ingredients - All ingredients
 * @returns Slot → planned meals
 */
const toDayMealPlan = (
    dayPlan: StoredMealPlans[ISODate] | undefined,
    dishes: readonly Dish[],
    ingredients: readonly Ingredient[],
): DayMealPlan => {
    const result: DayMealPlan = {};
    for (const [slot, entries] of Object.entries(dayPlan ?? {})) {
        result[slot] = slotItems(entries)
            .map((entry, index) => toMealPlanEntry(entry, index, dishes, ingredients))
            .filter((entry): entry is MealPlanEntry => entry !== null);
    }
    return result;
};

/**
 * Adds a dish to a meal slot for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param dishId - The dish ID to assign
 * @param [servingsEaten] - Portions of that dish this entry represents
 * @param [tuning] - Grams per portion that differ from the dish (ADR 0019)
 * @returns True if saved successfully, false on error
 */
export const saveMealPlanItemToDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    dishId: number,
    servingsEaten = 1,
    tuning?: MealTuning,
): Promise<boolean> => {
    try {
        const entry: Omit<StoredMealPlanEntry, 'entryId'> = { dishId, servingsEaten: normalizeServings(servingsEaten), consumedAt: null };
        if (isTuned(tuning)) entry.tuning = tuning;
        await appendEntry(date, mealSlot, entry);
        return true;
    } catch (error) {
        logger.error('Error saving meal plan item:', error);
        return false;
    }
};

/**
 * Adds a one-off meal, one without a dish, to a meal slot for a given date.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param meal - Its name and the nutrition of one portion
 * @param [servingsEaten] - Portions this entry represents
 * @returns True if saved successfully, false on error
 */
export const saveOneOffMealToDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    meal: OneOffMeal,
    servingsEaten = 1,
): Promise<boolean> => {
    try {
        await appendEntry(date, mealSlot, { oneOff: meal, servingsEaten: normalizeServings(servingsEaten), consumedAt: null });
        return true;
    } catch (error) {
        logger.error('Error saving one-off meal:', error);
        return false;
    }
};

/**
 * Loads the meal plan for a specific date, grouped by meal slot.
 * @param date - The date string (YYYY-MM-DD)
 * @returns Object mapping meal slots to arrays of dish entries
 */
export const getMealPlanForDateFromDB = async (date: ISODate): Promise<DayMealPlan> => {
    try {
        const { plans, dishes, ingredients } = await loadPlansWithDishes();
        return toDayMealPlan(plans[date], dishes, ingredients);
    } catch (error) {
        logger.error('Error loading meal plan:', error);
        return {};
    }
};

/**
 * Loads meal plans for a date range, grouped by date and meal slot.
 * @param startDate - Start date (YYYY-MM-DD), inclusive
 * @param endDate - End date (YYYY-MM-DD), inclusive
 * @returns Nested object mapping dates to slots to dish arrays
 */
export const getMealPlanForWeekFromDB = async (startDate: ISODate, endDate: ISODate): Promise<WeekMealPlan> => {
    try {
        const { plans, dishes, ingredients } = await loadPlansWithDishes();
        const weekPlan: WeekMealPlan = {};
        for (const [date, dayPlan] of Object.entries(plans)) {
            if (date < startDate || date > endDate) continue;
            // The week view does not report the recipe's portion count.
            const day: WeekMealPlan[ISODate] = {};
            for (const [slot, meals] of Object.entries(toDayMealPlan(dayPlan, dishes, ingredients))) {
                day[slot] = meals.map(({ servings: _servings, ...meal }) => meal);
            }
            weekPlan[date] = day;
        }
        return weekPlan;
    } catch (error) {
        logger.error('Error loading week meal plan:', error);
        return {};
    }
};

/**
 * Deletes a meal plan entry by specific entry ID or all entries for a date/slot.
 * @param date - The date string (YYYY-MM-DD)
 * @param mealSlot - The meal slot identifier
 * @param [entryId] - Specific entry ID to delete; if null, deletes entire slot
 * @returns True if deleted successfully, false on error
 */
export const deleteMealPlanItemFromDB = async (
    date: ISODate,
    mealSlot: MealSlot,
    entryId: string | null = null,
): Promise<boolean> => {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.MEAL_PLANS);
        if (!json) return true;

        const plans = JSON.parse(json) as StoredMealPlans;
        const day = plans[date];
        const stored = day?.[mealSlot];
        if (day && stored !== undefined) {
            if (entryId !== null) {
                // Remove specific entry by entryId
                const remaining = slotItems(stored).filter(entry => {
                    const eId = typeof entry === 'object' ? entry.entryId : null;
                    return eId !== entryId;
                });

                // If array is empty, remove the slot entirely
                if (remaining.length === 0) {
                    delete day[mealSlot];
                } else {
                    day[mealSlot] = remaining;
                }
            } else {
                // Remove entire slot (backward compatibility)
                delete day[mealSlot];
            }
        }

        await AsyncStorage.setItem(STORAGE_KEYS.MEAL_PLANS, JSON.stringify(plans));
        return true;
    } catch (error) {
        logger.error('Error deleting meal plan item:', error);
        return false;
    }
};
