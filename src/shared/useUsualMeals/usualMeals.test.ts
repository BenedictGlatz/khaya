import type { WeekMealPlan, WeekMealPlanEntry } from '@core/storage/types';
import { usualMealOfDishes } from './usualMeals';

const entry = (dishId: number | null): WeekMealPlanEntry => ({ dishId } as WeekMealPlanEntry);

describe('usualMealOfDishes', () => {
    it('takes the meal a dish is planned for most often, snacks counted together', () => {
        const plan: WeekMealPlan = {
            '2026-12-19': { breakfast: [entry(1)], snack1: [entry(2)], dinner: [entry(1)] },
            '2026-12-20': { dinner: [entry(1)], snack2: [entry(2), entry(null)] },
        };
        const usual = usualMealOfDishes(plan);
        expect(usual.get(1)).toBe('dinner');
        expect(usual.get(2)).toBe('snack');
        expect(usual.size).toBe(2);
    });

    it('gives a tie to the earlier meal of the day', () => {
        const plan: WeekMealPlan = { '2026-12-19': { dinner: [entry(1)], lunch: [entry(1)] } };
        expect(usualMealOfDishes(plan).get(1)).toBe('lunch');
    });
});

