import { renderHook, waitFor } from '@testing-library/react-native';
import { getMealPlanForWeek } from '@core/storage';
import type { Dish, WeekMealPlan, WeekMealPlanEntry } from '@core/storage/types';
import { toPrepMeals, useMealPreps } from './useMealPreps';

const chili = {
    id: 7, name: 'Chili', servings: 2, totalCalories: 1600, totalProtein: 90, totalCarbs: 150, totalFat: 50, totalPrice: 4,
    ingredients: [{ ingredientId: 1, grams: 200 }],
} as unknown as Dish;

const entry = (entryId: string, extra: Partial<WeekMealPlanEntry> = {}): WeekMealPlanEntry => ({
    entryId, dishId: 7, dishName: 'Chili', servingsEaten: 1, consumedAt: null,
    calories: 800, protein: 45, carbs: 75, fat: 25, price: 2, ...extra,
});

const plan: WeekMealPlan = {
    '2026-12-19': { dinner: [entry('sat')] },
    '2026-12-20': { dinner: [entry('sun')], lunch: [entry('once', { dishId: null, oneOff: { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 } })] },
    '2026-12-21': { dinner: [entry('mon', { freshlyCooked: true })] },
};

describe('toPrepMeals', () => {
    it('lists every planned meal with its day, slot and mark', () => {
        const meals = toPrepMeals(plan);
        expect(meals).toHaveLength(4);
        expect(meals).toContainEqual(expect.objectContaining({ date: '2026-12-21', slot: 'dinner', entryId: 'mon', dishId: 7, freshlyCooked: true }));
    });
});

describe('useMealPreps', () => {
    it('reads two weeks either side of the day and finds the cook, the prepped meal and the one cooked fresh', async () => {
        jest.mocked(getMealPlanForWeek).mockResolvedValue(plan);
        const { result } = renderHook(() => useMealPreps('2026-12-20', [chili], 'marker'));

        await waitFor(() => expect(result.current.get('sat')?.kind).toBe('cook'));
        expect(getMealPlanForWeek).toHaveBeenCalledWith('2026-12-06', '2027-01-03');
        expect(result.current.get('sun')?.kind).toBe('prepped');
        expect(result.current.get('mon')).toEqual({ kind: 'fresh', previousDate: '2026-12-20' });
        expect(result.current.has('once')).toBe(false);
    });
});
