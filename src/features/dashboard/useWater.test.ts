import { act, renderHook } from '@testing-library/react-native';
import { loadBodyWeight, loadWaterActivityOn, loadWaterCardMode, loadWaterGlasses, loadWaterGoal, loadWaterPerHour, saveWaterGlasses } from '@core/storage';
import { playChoice } from '@core/sound';
import { useWater } from './useWater';

jest.mock('@core/sound', () => ({ ...jest.requireActual<object>('@core/sound'), playSound: jest.fn(), playChoice: jest.fn() }));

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

    it('recommends an amount from the body weight, and more for a sauna session (#368, #433)', async () => {
        jest.mocked(loadBodyWeight).mockResolvedValueOnce(100);
        const { result, rerender } = renderHook(({ sauna }: { sauna: number }) => useWater(DATE, 0, sauna), { initialProps: { sauna: 0 } });
        await act(() => result.current.reload());
        expect(result.current.goal).toBe(10);
        rerender({ sauna: 2 });
        expect(result.current.goal).toBe(12);
    });

    it('asks for more on a strenuous day, unless switched off (#421)', async () => {
        const { result } = renderHook(() => useWater(DATE, 1.5));
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ goal: 11, activityExtra: 3 });

        // The user's own amount per hour (#438).
        jest.mocked(loadWaterPerHour).mockResolvedValueOnce(4);
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ goal: 14, activityExtra: 6 });

        jest.mocked(loadWaterActivityOn).mockResolvedValueOnce(false);
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ goal: 8, activityExtra: 0 });
    });

    it('keeps the logged glasses while it only shows the goal (#527)', async () => {
        jest.mocked(loadWaterGlasses).mockResolvedValue(3);
        jest.mocked(loadWaterCardMode).mockResolvedValueOnce('show');
        const { result } = renderHook(() => useWater(DATE));
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ mode: 'show', goal: 8 });
        await act(() => result.current.reload());
        expect(result.current).toMatchObject({ mode: 'track', glasses: 3 });
        expect(saveWaterGlasses).not.toHaveBeenCalled();
        jest.mocked(loadWaterGlasses).mockResolvedValue(0);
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

        it('bubbles glass by glass and celebrates the goal once (#450)', () => {
            const heard = (): (string | undefined)[] => jest.mocked(playChoice).mock.calls.map(([choice]) => choice?.sound);
            const { result } = renderHook(() => useWater(DATE));
            act(() => result.current.fillUp());
            act(() => { jest.advanceTimersByTime(5000); });
            expect(heard()).toEqual([...Array<string>(7).fill('bubble'), 'water-goal']);
            jest.mocked(playChoice).mockClear();
            act(() => result.current.addGlass());
            act(() => result.current.removeGlass());
            expect(heard()).toEqual(['glass', 'glass-back']);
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
