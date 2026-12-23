/**
 * In which meals the user usually plans each dish (#234), learned from the
 * planner instead of entered per dish: Claude sees, for example, that the
 * muesli is a breakfast and the chili a dinner, and when each was last planned.
 */
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { slotEntries } from './readTools';
import { DATA_KEYS, readParts } from './userRecords';
import type { ToolContext } from './userRecords';

/** How many weeks back the habits are learned from. */
export const HABIT_WEEKS_BACK = 8;
/** How many days ahead already planned meals count too. */
export const HABIT_DAYS_AHEAD = 14;
const DAYS_PER_WEEK = 7;

/** The meal a slot belongs to: the snack slots (snack1, snack2, …) count as one. */
export type MealGroup = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'supplements';

/** How a dish has been planned. */
export interface DishHabit {
    /** How often in each meal, only the meals it was planned in. */
    usualSlots: Partial<Record<MealGroup, number>>;
    /** The latest day it is planned on. */
    lastPlanned: string;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const mealGroup = (slot: string): MealGroup | null => {
    if (slot === 'breakfast' || slot === 'lunch' || slot === 'dinner' || slot === 'supplements') return slot;
    return slot.startsWith('snack') ? 'snack' : null;
};

/**
 * Counts per dish how often it is planned in each meal, over the stored days given.
 * @param days - Date → the stored day (slot → entries)
 * @returns Dish id → its habit; dishes never planned are missing
 */
export const dishHabits = (days: ReadonlyMap<string, unknown>): Map<number, DishHabit> => {
    const habits = new Map<number, DishHabit>();
    for (const [date, day] of days) {
        if (!isObject(day)) continue;
        for (const [slot, stored] of Object.entries(day)) {
            const group = mealGroup(slot);
            if (group === null) continue;
            for (const entry of slotEntries(stored)) {
                if (typeof entry.dishId !== 'number') continue;
                const habit = habits.get(entry.dishId) ?? { usualSlots: {}, lastPlanned: date };
                habit.usualSlots[group] = (habit.usualSlots[group] ?? 0) + 1;
                if (date > habit.lastPlanned) habit.lastPlanned = date;
                habits.set(entry.dishId, habit);
            }
        }
    }
    return habits;
};

/**
 * The habits learned from the planner around today: the last weeks and the days already planned ahead.
 * @param context - Who is asking
 * @param today - The day to count around, YYYY-MM-DD
 * @returns Dish id → its habit
 */
export const loadDishHabits = async (context: ToolContext, today: string): Promise<Map<number, DishHabit>> => {
    const day = fromLocalISODate(today);
    const from = toLocalISODate(addDays(day, -HABIT_WEEKS_BACK * DAYS_PER_WEEK));
    const to = toLocalISODate(addDays(day, HABIT_DAYS_AHEAD));
    return dishHabits(await readParts(context, DATA_KEYS.mealPlans, { from, to }));
};
