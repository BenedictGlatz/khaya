import { renderHook, act, waitFor } from '@testing-library/react-native';
import {
    deleteMealPlanItem,
    getMealPlanForDate,
    loadDynamicSlots,
    saveDynamicSlots,
    saveMealPlanItem,
    toggleMealConsumed,
    updateMealServings,
} from '@core/storage';
import * as Haptics from 'expo-haptics';
import type { DayMealPlan, MealPlanEntry } from '@core/storage/types';
import { useDayPlan } from './useDayPlan';

const DATE = '2026-12-14';

const meal = (entryId: string, servingsEaten = 1): MealPlanEntry => ({
    entryId, dishId: 1, dishName: 'Oats', servings: 1, servingsEaten, consumedAt: null,
    calories: 400, protein: 20, carbs: 60, fat: 8, price: 1,
});

describe('useDayPlan', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(getMealPlanForDate).mockResolvedValue({});
        jest.mocked(loadDynamicSlots).mockResolvedValue([]);
    });

    it('shows no snacks on a day with none stored', async () => {
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(loadDynamicSlots).toHaveBeenCalled());
        expect(result.current.snackKeys).toEqual([]);
    });

    it('shows the snacks stored for the day', async () => {
        jest.mocked(loadDynamicSlots).mockResolvedValue(['snack2', 'snack1']);
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(result.current.snackKeys).toEqual(['snack1', 'snack2']));
    });

    it('stores a dish and re-reads the day', async () => {
        const { result } = renderHook(() => useDayPlan(DATE));
        const stored: DayMealPlan = { breakfast: [meal('a')] };
        jest.mocked(getMealPlanForDate).mockResolvedValue(stored);
        await act(async () => {
            await result.current.addDish('breakfast', 1);
        });
        expect(saveMealPlanItem).toHaveBeenCalledWith(DATE, 'breakfast', 1);
        expect(result.current.plan).toEqual(stored);
    });

    it('taps the hand and stores the meal as eaten', async () => {
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(loadDynamicSlots).toHaveBeenCalled());

        await act(async () => {
            await result.current.toggleEaten('e1');
        });

        expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
        expect(toggleMealConsumed).toHaveBeenCalledWith('e1');
    });

    it('steps the servings to the next size', async () => {
        const { result } = renderHook(() => useDayPlan(DATE));
        await act(async () => {
            await result.current.cycleServings(meal('a', 1));
        });
        expect(updateMealServings).toHaveBeenCalledWith('a', expect.any(Number));
        expect(jest.mocked(updateMealServings).mock.calls[0]?.[1]).not.toBe(1);
    });

    it('adds the next snack number and stores the slots', async () => {
        jest.mocked(loadDynamicSlots).mockResolvedValue(['snack1', 'snack2']);
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(result.current.snackKeys).toHaveLength(2));
        act(() => result.current.addSnack());
        expect(result.current.snackKeys).toEqual(['snack1', 'snack2', 'snack3']);
        expect(saveDynamicSlots).toHaveBeenCalledWith(DATE, ['snack1', 'snack2', 'snack3']);
    });

    it('deletes a snack together with its meals, and stores that', async () => {
        jest.mocked(loadDynamicSlots).mockResolvedValue(['snack1', 'snack2']);
        jest.mocked(getMealPlanForDate).mockResolvedValue({ snack2: [meal('x'), meal('y')] });
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(result.current.plan.snack2).toHaveLength(2));
        jest.mocked(getMealPlanForDate).mockResolvedValue({});
        await act(async () => {
            await result.current.deleteSnack('snack2');
        });
        expect(deleteMealPlanItem).toHaveBeenCalledTimes(2);
        expect(saveDynamicSlots).toHaveBeenLastCalledWith(DATE, ['snack1']);
        expect(result.current.snackKeys).toEqual(['snack1']);
    });
});
