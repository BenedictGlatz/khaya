import { act, renderHook } from '@testing-library/react-native';
import { loadStressLevels, saveStressLevel } from '@core/storage';
import { useStress } from './useStress';

describe('useStress', () => {
    beforeEach(() => jest.clearAllMocks());

    it('loads this week and the one before, from the chosen weekday (#395)', async () => {
        jest.mocked(loadStressLevels).mockResolvedValueOnce({ '2026-12-20': 3 });
        // A Sunday, with weeks from Saturday.
        const { result } = renderHook(() => useStress('2026-12-20', 6));
        await act(() => result.current.reload());
        const { previous, current } = result.current.weeks;
        expect(current).toEqual(['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']);
        expect([previous[0], previous[6]]).toEqual(['2026-12-12', '2026-12-18']);
        expect(loadStressLevels).toHaveBeenCalledWith([...previous, ...current]);
        expect(result.current.levels).toEqual({ '2026-12-20': 3 });
    });

    it('sets a level for several days at once and clears one, saving at once', () => {
        const { result } = renderHook(() => useStress('2026-12-20', 1));
        act(() => result.current.setLevel(['2026-12-19', '2026-12-20'], 5));
        expect(result.current.levels).toEqual({ '2026-12-19': 5, '2026-12-20': 5 });
        expect(saveStressLevel).toHaveBeenLastCalledWith(['2026-12-19', '2026-12-20'], 5);
        act(() => result.current.setLevel(['2026-12-20'], null));
        expect(result.current.levels).toEqual({ '2026-12-19': 5 });
    });
});
