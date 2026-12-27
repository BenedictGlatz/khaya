import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { usePlanIntro } from './usePlanIntro';

describe('usePlanIntro', () => {
    it('is new until it begins, and stays over', async () => {
        jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce(null);
        const { result } = renderHook(() => usePlanIntro());
        expect(result.current.state).toBe('over');
        await waitFor(() => expect(result.current.state).toBe('new'));
        act(() => result.current.begin());
        expect(AsyncStorage.setItem).toHaveBeenLastCalledWith('training_plan_intro', 'begun');
        act(() => result.current.finish());
        expect(result.current.state).toBe('over');
        expect(AsyncStorage.setItem).toHaveBeenLastCalledWith('training_plan_intro', 'over');
    });

    it('shows nothing when it cannot be read', async () => {
        jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('full'));
        const { result } = renderHook(() => usePlanIntro());
        await act(async () => { await Promise.resolve(); });
        expect(result.current.state).toBe('over');
    });
});
