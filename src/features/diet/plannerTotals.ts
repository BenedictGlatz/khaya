/**
 * The planner's sums: a day's totals, the week's daily average, whether a
 * figure hits its target, and the portion steps of a planned meal.
 */
import type { DayMealPlan } from '@core/storage/types';
import { DAYS_PER_WEEK } from '@core/constants';

/** Calories in kcal, macros in grams. */
export interface MacroTotals {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

/** How a figure compares with its target. */
export type TargetStatus = 'under' | 'hit' | 'over';

/** A macro hits its target within this share of it either way. */
export const MACRO_TOLERANCE_SHARE = 0.1;

const ZERO_TOTALS: MacroTotals = Object.freeze({ calories: 0, protein: 0, carbs: 0, fat: 0 });

/**
 * Adds up every meal of a day.
 * @param plan - The day's meals by slot
 * @returns The day's totals
 */
export const sumDay = (plan: DayMealPlan): MacroTotals => {
    const totals = { ...ZERO_TOTALS };
    for (const meals of Object.values(plan)) {
        for (const meal of meals) {
            totals.calories += meal.calories || 0;
            totals.protein += meal.protein || 0;
            totals.carbs += meal.carbs || 0;
            totals.fat += meal.fat || 0;
        }
    }
    return totals;
};

/**
 * The average day of a planner week: everything planned in its seven days,
 * divided by seven. A day with nothing planned counts as a day of zero, so the
 * average says what the week holds per day, not per planned day.
 * @param days - Each day's totals; a shorter list counts the missing days as zero
 * @returns The week's totals divided by seven
 */
export const averageWeekDay = (days: readonly MacroTotals[]): MacroTotals => {
    const sum = { ...ZERO_TOTALS };
    for (const day of days) {
        sum.calories += day.calories;
        sum.protein += day.protein;
        sum.carbs += day.carbs;
        sum.fat += day.fat;
    }
    return {
        calories: sum.calories / DAYS_PER_WEEK,
        protein: sum.protein / DAYS_PER_WEEK,
        carbs: sum.carbs / DAYS_PER_WEEK,
        fat: sum.fat / DAYS_PER_WEEK,
    };
};

/**
 * Compares a figure with its target.
 * @param current - What is planned
 * @param target - What is aimed for
 * @param tolerance - How far off still counts as a hit, either way
 * @returns 'hit' within the tolerance, otherwise 'under' or 'over'
 */
export const targetStatus = (current: number, target: number, tolerance: number): TargetStatus => {
    if (Math.abs(current - target) <= tolerance) return 'hit';
    return current > target ? 'over' : 'under';
};

/** How many of some meals are ticked off: none, some, all, or there are no meals. */
export type EatenState = 'empty' | 'none' | 'some' | 'all';

/**
 * Whether none, some or all of some planned meals are ticked off, for the day's
 * and the week's check box (#245).
 * @param meals - The meals, each with its check-off time or null
 * @returns 'empty' without meals, else how many are ticked
 */
export const eatenState = (meals: readonly { consumedAt: string | null }[]): EatenState => {
    if (meals.length === 0) return 'empty';
    let ticked = 0;
    for (const meal of meals) {
        if (meal.consumedAt) ticked += 1;
    }
    if (ticked === 0) return 'none';
    return ticked === meals.length ? 'all' : 'some';
};
