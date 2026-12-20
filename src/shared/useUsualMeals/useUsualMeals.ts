import { useCallback, useState } from 'react';
import { getMealPlanForWeek } from '@core/storage';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { createLogger } from '@core/logger';
import type { MealArtKind } from '@shared/MealArt';
import { usualMealOfDishes } from './usualMeals';

const logger = createLogger('useUsualMeals');

// How far back and ahead the plan is read to learn each dish's usual meal.
const DAYS_BACK = 56;
const DAYS_AHEAD = 13;

/** What {@link useUsualMeals} hands a screen. */
export interface UsualMeals {
    /** Each planned dish's usual meal, by dish id. */
    usualMeals: Map<number, MealArtKind>;
    /** Reads the plan again. */
    reload: () => Promise<void>;
}

/**
 * The meal each dish is usually planned for, learned from eight weeks of the
 * plan and the two weeks ahead. Loaded when the screen calls `reload`.
 * @returns The usual meals and the reload
 */
export const useUsualMeals = (): UsualMeals => {
    const [usualMeals, setUsualMeals] = useState<Map<number, MealArtKind>>(new Map());
    const reload = useCallback(async (): Promise<void> => {
        try {
            const today = new Date();
            const plan = await getMealPlanForWeek(toLocalISODate(addDays(today, -DAYS_BACK)), toLocalISODate(addDays(today, DAYS_AHEAD)));
            setUsualMeals(usualMealOfDishes(plan));
        } catch (error) {
            logger.error('Failed to read the plan:', error);
        }
    }, []);
    return { usualMeals, reload };
};
