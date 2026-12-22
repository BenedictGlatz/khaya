import { act, renderHook } from '@testing-library/react-native';
import { addCaffeineIntake, loadCaffeineIntakes, loadCaffeineSettings, removeCaffeineIntake } from '@core/storage';
import { useCaffeine } from './useCaffeine';

const NOW = new Date(2026, 11, 22, 15, 0);

describe('useCaffeine', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.useFakeTimers({ now: NOW });
    });
    afterEach(() => jest.useRealTimers());

    it('loads the last days and works with the user\'s settings (#332)', async () => {
        jest.mocked(loadCaffeineIntakes).mockResolvedValueOnce([{ id: 'a', at: new Date(2026, 11, 22, 11, 0).toISOString(), mg: 160 }]);
        jest.mocked(loadCaffeineSettings).mockResolvedValueOnce({ halfLifeHours: 4, thresholdMg: 40 });
        const { result } = renderHook(() => useCaffeine());
        await act(() => result.current.reload());
        expect(loadCaffeineIntakes).toHaveBeenCalledWith(['2026-12-22', '2026-12-21', '2026-12-20']);
        expect(result.current.mgInBody).toBeCloseTo(80);
        expect(result.current.bedtime).toEqual(new Date(2026, 11, 22, 19, 0));
    });

    it('adds and removes an intake at once, and lets it wear off as time passes', () => {
        const { result } = renderHook(() => useCaffeine());
        act(() => result.current.add(NOW, 80, 'espresso'));
        expect(result.current.mgInBody).toBeCloseTo(80);
        const intake = result.current.intakes[0]!;
        expect(addCaffeineIntake).toHaveBeenCalledWith(intake);

        act(() => { jest.advanceTimersByTime(5 * 60 * 60 * 1000); });
        expect(result.current.mgInBody).toBeCloseTo(40);

        act(() => result.current.remove(intake));
        expect(removeCaffeineIntake).toHaveBeenCalledWith(intake);
        expect(result.current.mgInBody).toBe(0);
        expect(result.current.bedtime).toBeNull();
    });
});
