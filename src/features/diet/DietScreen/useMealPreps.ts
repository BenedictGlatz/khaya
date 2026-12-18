import { useEffect, useState } from 'react';
import { getMealPlanForWeek } from '@core/storage';
import type { Dish, ISODate, WeekMealPlan } from '@core/storage/types';
import { mealPrepRoles } from '@core/calculations';
import type { MealPrepRole, PrepMeal } from '@core/calculations';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { createLogger } from '@core/logger';

const logger = createLogger('useMealPreps');

// How far around the shown day meals are read: a prep may have been cooked days
// before it and may last days after it. Two weeks either way covers any real prep.
const PREP_LOOK_AROUND_DAYS = 14;

/**
 * The planned meals of several days as meal prep needs them.
 * @param plan - Date → slot → entries
 * @returns One item per planned meal
 */
export const toPrepMeals = (plan: WeekMealPlan): PrepMeal[] => {
    const meals: PrepMeal[] = [];
    for (const [date, slots] of Object.entries(plan)) {
        for (const [slot, entries] of Object.entries(slots)) {
            for (const entry of entries) {
                meals.push({
                    date,
                    slot,
                    entryId: entry.entryId,
                    dishId: entry.dishId,
                    servingsEaten: entry.servingsEaten,
                    tuning: entry.tuning,
                    oneOff: entry.oneOff,
                    freshlyCooked: entry.freshlyCooked,
                });
            }
        }
    }
    return meals;
};

/**
 * What each planned meal around a day is in a meal prep (#241): cooked that
 * day, eaten from an earlier cook, or marked as cooked fresh.
 * @param date - The day shown in the planner
 * @param dishes - All dishes
 * @param changeMarker - Anything that changes when a meal of the day changed, so the days are read again
 * @returns Entry id → its role; meals outside any prep are absent
 */
export const useMealPreps = (date: ISODate, dishes: readonly Dish[], changeMarker: unknown): Map<string, MealPrepRole> => {
    const [plan, setPlan] = useState<WeekMealPlan>({});

    useEffect(() => {
        let isCurrent = true;
        const day = fromLocalISODate(date);
        const from = toLocalISODate(addDays(day, -PREP_LOOK_AROUND_DAYS));
        const to = toLocalISODate(addDays(day, PREP_LOOK_AROUND_DAYS));
        getMealPlanForWeek(from, to)
            .then(loaded => {
                if (isCurrent) setPlan(loaded);
            })
            .catch(error => logger.error('Failed to load the days around for meal prep:', error));
        return () => {
            isCurrent = false;
        };
    }, [date, changeMarker]);

    return mealPrepRoles(toPrepMeals(plan), dishes);
};
