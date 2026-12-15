import { renderHook, act } from '@testing-library/react-native';
import {
    deleteMealPlanItem,
    getMealPlanForDate,
    getWeekMealData,
    saveMealPlanItem,
    saveWeekPreset,
} from '@core/storage';
import type { WeekPreset } from '@core/storage/types';
import { usePresetMenu } from './usePresetMenu';

const WEEK = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];

describe('usePresetMenu', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(getWeekMealData).mockResolvedValue({});
        jest.mocked(getMealPlanForDate).mockResolvedValue({});
    });

    it('refuses to save a week with nothing planned', async () => {
        const { result } = renderHook(() => usePresetMenu(WEEK));
        let outcome = '';
        await act(async () => {
            outcome = await result.current.saveWeek('Empty');
        });
        expect(outcome).toBe('empty');
        expect(saveWeekPreset).not.toHaveBeenCalled();
    });

    it('saves the planned week under the given name', async () => {
        jest.mocked(getWeekMealData).mockResolvedValue({ '0': { breakfast: [1] } });
        const { result } = renderHook(() => usePresetMenu(WEEK));
        let outcome = '';
        await act(async () => {
            outcome = await result.current.saveWeek('Cut week');
        });
        expect(outcome).toBe('saved');
        expect(saveWeekPreset).toHaveBeenCalledWith({ name: 'Cut week', days: { '0': { breakfast: [1] } } });
    });

    it('replaces each covered day of the displayed week with the preset', async () => {
        jest.mocked(getMealPlanForDate).mockResolvedValue({
            lunch: [{ entryId: 'old', dishId: 9, dishName: 'Old', servings: 1, servingsEaten: 1, consumedAt: null, calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 }],
        });
        const preset: WeekPreset = { id: 'p', name: 'P', createdAt: '2026-12-01T00:00:00.000Z', days: { '2': { dinner: [4, 5] } } };
        const { result } = renderHook(() => usePresetMenu(WEEK));
        await act(async () => {
            await result.current.applyPreset(preset);
        });
        expect(getMealPlanForDate).toHaveBeenCalledWith('2026-12-16');
        expect(deleteMealPlanItem).toHaveBeenCalledWith('2026-12-16', 'lunch', 'old');
        expect(saveMealPlanItem).toHaveBeenCalledWith('2026-12-16', 'dinner', 4, 1, undefined);
        expect(saveMealPlanItem).toHaveBeenCalledWith('2026-12-16', 'dinner', 5, 1, undefined);
    });
});
