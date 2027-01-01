import { renderHook, act, waitFor } from '@testing-library/react-native';
import {
    deleteMealPlanItem,
    getMealPlanForDate,
    loadDynamicSlots,
    saveDynamicSlots,
    saveMealPlanItem,
    saveOneOffMeal,
    setMealTuning,
    setMealsConsumed,
    updateMealServings,
} from '@core/storage';
import * as Haptics from 'expo-haptics';
import type { DayMealPlan, MealPlanEntry } from '@core/storage/types';
import { playChoice, playSound } from '@core/sound';
import { useDayPlan } from './useDayPlan';

jest.mock('@core/sound', () => ({ ...jest.requireActual<object>('@core/sound'), playSound: jest.fn(), playChoice: jest.fn() }));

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
        expect(result.current.slotOrder).toEqual(['breakfast', 'lunch', 'dinner', 'supplements']);
    });

    it('shows the snacks stored for the day', async () => {
        jest.mocked(loadDynamicSlots).mockResolvedValue(['snack2', 'snack1']);
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(result.current.slotOrder).toEqual(['breakfast', 'lunch', 'dinner', 'snack1', 'snack2', 'supplements']));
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
            await result.current.toggleEaten(meal('e1', 1));
        });

        expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
        expect(setMealsConsumed).toHaveBeenCalledWith(['e1'], true);
    });

    it('sounds how far along the day is, and plainly for other days (#450)', async () => {
        jest.mocked(getMealPlanForDate).mockResolvedValue({ breakfast: [{ ...meal('a'), consumedAt: '2026-12-14T08:00:00.000Z' }], lunch: [meal('b')] });
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(result.current.plan.lunch).toHaveLength(1));
        await act(async () => { await result.current.toggleEaten(meal('b')); });
        expect(playChoice).toHaveBeenLastCalledWith({ sound: 'done', rate: 1 });
        await act(async () => { await result.current.setDayEaten(false); });
        expect(playChoice).toHaveBeenLastCalledWith({ sound: 'untick', rate: 1 });
        await act(async () => { await result.current.setMealsEaten(['a', 'elsewhere'], true); });
        expect(playSound).toHaveBeenCalledWith('tick');
    });

    it('stores the portions chosen on the slider, and no tuning that did not change', async () => {
        const { result } = renderHook(() => useDayPlan(DATE));
        await act(async () => {
            await result.current.saveMeal(meal('a', 1), 0.7, null);
        });
        expect(updateMealServings).toHaveBeenCalledWith('a', 0.7);
        expect(setMealTuning).not.toHaveBeenCalled();
    });

    it('stores a new tuning, and clears one set back to the dish, without touching unchanged portions', async () => {
        const { result } = renderHook(() => useDayPlan(DATE));
        await act(async () => {
            await result.current.saveMeal(meal('a', 1), 1, { 3: 80 });
        });
        expect(setMealTuning).toHaveBeenCalledWith('a', { 3: 80 });
        await act(async () => {
            await result.current.saveMeal({ ...meal('a', 1), tuning: { 3: 80 } }, 1, null);
        });
        expect(setMealTuning).toHaveBeenLastCalledWith('a', null);
        expect(updateMealServings).not.toHaveBeenCalled();
    });

    it('plans a one-off meal in a slot', async () => {
        const doener = { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 };
        const { result } = renderHook(() => useDayPlan(DATE));
        await act(async () => {
            await result.current.addOneOff('lunch', doener);
        });
        expect(saveOneOffMeal).toHaveBeenCalledWith(DATE, 'lunch', doener);
    });

    it('adds the next snack number and stores the slots', async () => {
        jest.mocked(loadDynamicSlots).mockResolvedValue(['snack1', 'snack2']);
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(result.current.slotOrder).toHaveLength(6));
        await act(() => result.current.addSnack([DATE], 'dinner'));
        expect(result.current.slotOrder).toEqual(['breakfast', 'lunch', 'dinner', 'snack1', 'snack2', 'snack3', 'supplements']);
        expect(saveDynamicSlots).toHaveBeenCalledTimes(1);
        expect(saveDynamicSlots).toHaveBeenCalledWith(DATE, ['breakfast', 'lunch', 'dinner', 'snack1', 'snack2', 'snack3', 'supplements']);
    });

    it('adds a snack to every day of a week, each after the ones it has (#367)', async () => {
        const nextDay = '2026-12-15';
        jest.mocked(loadDynamicSlots).mockImplementation(async day => (day === nextDay ? ['breakfast', 'snack1', 'lunch', 'dinner'] : []));
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(loadDynamicSlots).toHaveBeenCalled());
        await act(() => result.current.addSnack([DATE, nextDay], 'dinner'));
        expect(saveDynamicSlots).toHaveBeenCalledWith(DATE, ['breakfast', 'lunch', 'dinner', 'snack1', 'supplements']);
        expect(saveDynamicSlots).toHaveBeenCalledWith(nextDay, ['breakfast', 'snack1', 'lunch', 'dinner', 'snack2', 'supplements']);
        expect(result.current.slotOrder).toEqual(['breakfast', 'lunch', 'dinner', 'snack1', 'supplements']);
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
        expect(saveDynamicSlots).toHaveBeenLastCalledWith(DATE, ['breakfast', 'lunch', 'dinner', 'snack1', 'supplements']);
        expect(result.current.slotOrder).toEqual(['breakfast', 'lunch', 'dinner', 'snack1', 'supplements']);
    });

    it('moves a snack between the main meals and stores the whole order (#345)', async () => {
        jest.mocked(loadDynamicSlots).mockResolvedValue(['snack1']);
        const { result } = renderHook(() => useDayPlan(DATE));
        await waitFor(() => expect(result.current.slotOrder).toHaveLength(5));
        act(() => result.current.moveSlot(3, 1));
        expect(result.current.slotOrder).toEqual(['breakfast', 'snack1', 'lunch', 'dinner', 'supplements']);
        expect(saveDynamicSlots).toHaveBeenLastCalledWith(DATE, ['breakfast', 'snack1', 'lunch', 'dinner', 'supplements']);
        // A new snack goes to the end, after dinner.
        await act(() => result.current.addSnack([DATE], 'dinner'));
        expect(result.current.slotOrder).toEqual(['breakfast', 'snack1', 'lunch', 'dinner', 'snack2', 'supplements']);
    });
});
