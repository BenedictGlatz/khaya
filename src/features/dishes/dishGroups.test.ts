import type { Dish, WeekMealPlan, WeekMealPlanEntry } from '@core/storage/types';
import { groupDishesByMeal, usualMealOfDishes } from './dishGroups';

const entry = (dishId: number | null): WeekMealPlanEntry => ({ dishId } as WeekMealPlanEntry);
const dish = (id: number): Dish => ({ id, name: `Dish ${id}` } as Dish);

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

describe('groupDishesByMeal', () => {
    it('groups in the order of the day, never planned dishes last, empty groups left out', () => {
        const usual = new Map([[1, 'dinner' as const], [2, 'breakfast' as const], [4, 'dinner' as const]]);
        const groups = groupDishesByMeal([dish(1), dish(2), dish(3), dish(4)], usual);
        expect(groups.map(group => group.key)).toEqual(['breakfast', 'dinner', 'unplanned']);
        expect(groups[1]?.dishes.map(item => item.id)).toEqual([1, 4]);
    });
});
