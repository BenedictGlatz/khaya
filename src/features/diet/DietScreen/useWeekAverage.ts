import { useEffect, useState } from 'react';
import { getMealPlanForDate } from '@core/storage';
import type { DayMealPlan, ISODate } from '@core/storage/types';
import { createLogger } from '@core/logger';
import { averageWeekDay, sumDay } from '@features/diet/plannerTotals';
import type { MacroTotals } from '@features/diet/plannerTotals';

const logger = createLogger('useWeekAverage');

const ZERO: MacroTotals = { calories: 0, protein: 0, carbs: 0, fat: 0 };

/** A planned meal of the week, as the week's check box needs it. */
export interface WeekMeal {
    entryId: string;
    consumedAt: string | null;
}

/** The planner week's average day, and its meals. */
export interface WeekTotals {
    average: MacroTotals;
    /** Every planned meal of the week, for ticking the whole week off (#245). */
    meals: WeekMeal[];
    /** Each day's plan, for the week's vitamins and minerals (#528). */
    days: readonly DayMealPlan[];
}

// Every planned meal of some days, in day and slot order.
const mealsOf = (plans: readonly DayMealPlan[]): WeekMeal[] => {
    const meals: WeekMeal[] = [];
    for (const plan of plans) {
        for (const entries of Object.values(plan)) {
            for (const entry of entries) meals.push({ entryId: entry.entryId, consumedAt: entry.consumedAt });
        }
    }
    return meals;
};

/**
 * The average day of the planner week (all seven days' totals divided by
 * seven), and the week's planned meals.
 * @param dates - The week's days, as 'YYYY-MM-DD'
 * @param changeMarker - Anything that changes when a meal was added, removed or ticked, so the week is read again
 * @returns The average day's totals and the meals
 */
export const useWeekAverage = (dates: readonly ISODate[], changeMarker: unknown): WeekTotals => {
    const [totals, setTotals] = useState<WeekTotals>({ average: ZERO, meals: [], days: [] });
    // The dependency is the week's dates as one string, since a new array arrives each render.
    const weekKey = dates.join(',');

    useEffect(() => {
        let isCurrent = true;
        const load = async (): Promise<void> => {
            const plans = await Promise.all(weekKey.split(',').map(date => getMealPlanForDate(date)));
            if (isCurrent) setTotals({ average: averageWeekDay(plans.map(sumDay)), meals: mealsOf(plans), days: plans });
        };
        load().catch(error => logger.error('Failed to load the week:', error));
        return () => {
            isCurrent = false;
        };
    }, [weekKey, changeMarker]);

    return totals;
};
