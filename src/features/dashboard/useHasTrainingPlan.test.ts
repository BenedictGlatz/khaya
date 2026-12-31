import { act, renderHook } from '@testing-library/react-native';
import { loadTrainingSplits } from '@core/storage';
import { useHasTrainingPlan } from './useHasTrainingPlan';

describe('useHasTrainingPlan', () => {
    it('is true only with a plan in use', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([]);
        const without = renderHook(() => useHasTrainingPlan());
        await act(async () => undefined);
        expect(without.result.current).toBe(false);
        without.unmount();
        jest.mocked(loadTrainingSplits).mockResolvedValue([{ id: 'p1', name: 'Plan', createdAt: '2026-12-01', days: [] }]);
        const withPlan = renderHook(() => useHasTrainingPlan());
        await act(async () => undefined);
        expect(withPlan.result.current).toBe(true);
    });
});
