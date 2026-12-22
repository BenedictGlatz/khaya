import { act, renderHook } from '@testing-library/react-native';
import { loadBodyWeight, loadSaunaDay, loadSaunaDaysOn, loadSaunaWeekdays, loadWaterActivityOn, loadWaterGlasses, loadWaterGoal, saveSaunaDay, saveWaterGlasses } from '@core/storage';
import { useWater } from './useWater';

const DATE = '2026-12-20';

describe('useWater', () => {
    beforeEach(() => jest.clearAllMocks());

    it('loads the day and the own goal, and saves each glass at once', async () => {
        jest.mocked(loadWaterGlasses).mockResolvedValueOnce(2);
        jest.mocked(loadWaterGoal).mockResolvedValueOnce(10);
        const { result } = renderHook(() => useWater(DATE));
        await act(() => result.current.reload());
        expect(result.current.glasses).toBe(2);
        expect(result.current.goal).toBe(10);

        act(() => {
            result.current.addGlass();
            result.current.addGlass();
        });
        expect(result.current.glasses).toBe(4);
        expect(saveWaterGlasses).toHaveBeenLastCalledWith(DATE, 4);
    });

    it('never goes below none', () => {
        const { result } = renderHook(() => useWater(DATE));
        act(() => result.current.removeGlass());
        expect(result.current.glasses).toBe(0);
        expect(saveWaterGlasses).toHaveBeenLastCalledWith(DATE, 0);
    });

    it('recommends an amount from the body weight, and a litre more on a sauna day (#368)', async () => {
        jest.mocked(loadBodyWeight).mockResolvedValueOnce(100);
        jest.mocked(loadSaunaDaysOn).mockResolvedValueOnce(true);
        const { result } = renderHook(() => useWater(DATE));
        await act(() => result.current.reload());
        expect(result.current.goal).toBe(10);
        expect(result.current.saunaDay).toBe(false);

        act(() => result.current.toggleSaunaDay());
        expect(result.current.goal).toBe(14);
        expect(saveSaunaDay).toHaveBeenLastCalledWith(DATE, true);
        // Unticked again, the day follows the settings as before (#426).
        act(() => result.current.toggleSaunaDay());
        expect(saveSaunaDay).toHaveBeenLastCalledWith(DATE, null);
    });

    it('asks for more on a strenuous day, unless switched off (#421)', async () => {
        const { result } = renderHook(() => useWater(DATE, 1.5));
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ goal: 11, activityExtra: 3 });

        jest.mocked(loadWaterActivityOn).mockResolvedValueOnce(false);
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ goal: 8, activityExtra: 0 });
    });

    it('ignores the mark of a sauna day while the card does not offer them', async () => {
        jest.mocked(loadSaunaDay).mockResolvedValueOnce(true);
        const { result } = renderHook(() => useWater(DATE));
        await act(() => result.current.reload());
        expect(result.current.saunaDay).toBeNull();
        expect(result.current.goal).toBe(8);
    });

    it('ticks a weekly sauna day by itself, unless the day says otherwise (#399)', async () => {
        // 2026-12-20 is a Sunday.
        jest.mocked(loadSaunaDaysOn).mockResolvedValue(true);
        jest.mocked(loadSaunaWeekdays).mockResolvedValue([0]);
        const { result } = renderHook(() => useWater(DATE));
        await act(() => result.current.reload());
        expect(result.current.saunaDay).toBe(true);
        expect(result.current.goal).toBe(12);

        act(() => result.current.toggleSaunaDay());
        expect(saveSaunaDay).toHaveBeenCalledWith(DATE, false);
        jest.mocked(loadSaunaDay).mockResolvedValueOnce(false);
        await act(() => result.current.reload());
        expect(result.current.saunaDay).toBe(false);

        jest.mocked(loadSaunaDaysOn).mockResolvedValue(false);
        jest.mocked(loadSaunaWeekdays).mockResolvedValue([]);
    });

    describe('filling up', () => {
        beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        it('saves the goal at once and shows it glass by glass', () => {
            const { result } = renderHook(() => useWater(DATE));
            act(() => result.current.fillUp());
            expect(saveWaterGlasses).toHaveBeenCalledTimes(1);
            expect(saveWaterGlasses).toHaveBeenCalledWith(DATE, 8);
            expect(result.current.glasses).toBe(0);
            expect(result.current.run).toEqual({ target: 8, durationMs: 880 });
            act(() => { jest.advanceTimersByTime(110 * 3); });
            expect(result.current.glasses).toBe(3);
            act(() => { jest.advanceTimersByTime(5000); });
            expect(result.current.glasses).toBe(8);
            expect(result.current.run).toBeNull();
            // Full already: nothing more to do.
            act(() => result.current.fillUp());
            expect(saveWaterGlasses).toHaveBeenCalledTimes(1);
        });

        it('empties the same way, running on from what is shown', () => {
            const { result } = renderHook(() => useWater(DATE));
            act(() => result.current.fillUp());
            act(() => { jest.advanceTimersByTime(110 * 3); });
            act(() => result.current.empty());
            expect(saveWaterGlasses).toHaveBeenLastCalledWith(DATE, 0);
            expect(result.current.glasses).toBe(3);
            expect(result.current.run).toEqual({ target: 0, durationMs: 330 });
            act(() => { jest.advanceTimersByTime(110); });
            expect(result.current.glasses).toBe(2);
            act(() => { jest.advanceTimersByTime(5000); });
            expect(result.current.glasses).toBe(0);
        });

        it('a tap meanwhile ends the filling and counts from the goal', () => {
            const { result } = renderHook(() => useWater(DATE));
            act(() => result.current.fillUp());
            act(() => result.current.removeGlass());
            expect(result.current.glasses).toBe(7);
            expect(result.current.run).toBeNull();
            act(() => { jest.advanceTimersByTime(5000); });
            expect(result.current.glasses).toBe(7);
        });
    });
});
