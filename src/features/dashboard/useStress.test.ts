import { act, renderHook } from '@testing-library/react-native';
import { loadStressLevels, saveStressLevel } from '@core/storage';
import { useStress } from './useStress';

describe('useStress', () => {
    beforeEach(() => jest.clearAllMocks());

    it('loads the last seven days, today last (#317)', async () => {
        jest.mocked(loadStressLevels).mockResolvedValueOnce({ '2026-12-20': 3 });
        const { result } = renderHook(() => useStress('2026-12-20'));
        await act(() => result.current.reload());
        expect(result.current.days).toEqual([
            '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20',
        ]);
        expect(loadStressLevels).toHaveBeenCalledWith(result.current.days);
        expect(result.current.levels).toEqual({ '2026-12-20': 3 });
    });

    it('sets a level for several days at once and clears one, saving at once', () => {
        const { result } = renderHook(() => useStress('2026-12-20'));
        act(() => result.current.setLevel(['2026-12-19', '2026-12-20'], 5));
        expect(result.current.levels).toEqual({ '2026-12-19': 5, '2026-12-20': 5 });
        expect(saveStressLevel).toHaveBeenLastCalledWith(['2026-12-19', '2026-12-20'], 5);
        act(() => result.current.setLevel(['2026-12-20'], null));
        expect(result.current.levels).toEqual({ '2026-12-19': 5 });
    });
});
