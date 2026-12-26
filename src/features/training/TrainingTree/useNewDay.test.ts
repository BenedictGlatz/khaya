import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useNewDay } from './useNewDay';

const KEY = 'training_tree_day';
beforeEach(() => AsyncStorage.clear());

describe('useNewDay', () => {
    it('is no new day at the very first look, but the next day is, once', async () => {
        const first = renderHook(() => useNewDay('2026-12-22'));
        expect(first.result.current.isNewDay).toBeNull();
        await waitFor(() => expect(first.result.current.isNewDay).toBe(false));
        expect(await AsyncStorage.getItem(KEY)).toBe('2026-12-22');

        const next = renderHook(() => useNewDay('2026-12-23'));
        await waitFor(() => expect(next.result.current.isNewDay).toBe(true));
        act(() => next.result.current.markSeen());
        expect(next.result.current.isNewDay).toBe(false);
        expect(await AsyncStorage.getItem(KEY)).toBe('2026-12-23');
    });
});
