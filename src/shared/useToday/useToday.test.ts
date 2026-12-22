import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useToday } from './useToday';

describe('useToday', () => {
    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('moves on when the app comes back on the next day', () => {
        let emitChange: (state: AppStateStatus) => void = () => undefined;
        jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
            emitChange = listener as (state: AppStateStatus) => void;
            return { remove: jest.fn() };
        });
        jest.useFakeTimers({ now: new Date(2026, 11, 22, 23, 0) });
        const { result } = renderHook(() => useToday());
        expect(result.current).toBe('2026-12-22');

        jest.setSystemTime(new Date(2026, 11, 23, 7, 0));
        act(() => emitChange('active'));
        expect(result.current).toBe('2026-12-23');
    });
});
