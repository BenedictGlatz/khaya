import { act, renderHook } from '@testing-library/react-native';
import { loadWaterGlasses, loadWaterGoal, saveWaterGlasses } from '@core/storage';
import { useWater } from './useWater';

describe('useWater', () => {
    beforeEach(() => jest.clearAllMocks());

    it('loads the day and the goal, and saves each glass at once', async () => {
        jest.mocked(loadWaterGlasses).mockResolvedValueOnce(2);
        jest.mocked(loadWaterGoal).mockResolvedValueOnce(10);
        const { result } = renderHook(() => useWater('2026-12-20'));
        await act(() => result.current.reload());
        expect(result.current.glasses).toBe(2);
        expect(result.current.goal).toBe(10);

        act(() => {
            result.current.addGlass();
            result.current.addGlass();
        });
        expect(result.current.glasses).toBe(4);
        expect(saveWaterGlasses).toHaveBeenLastCalledWith('2026-12-20', 4);
    });

    it('never goes below none', () => {
        const { result } = renderHook(() => useWater('2026-12-20'));
        act(() => result.current.removeGlass());
        expect(result.current.glasses).toBe(0);
        expect(saveWaterGlasses).toHaveBeenLastCalledWith('2026-12-20', 0);
    });
});
