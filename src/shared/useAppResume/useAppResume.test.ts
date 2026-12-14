import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';
import { renderHook } from '@testing-library/react-native';
import { useAppResume } from './useAppResume';

describe('useAppResume', () => {
    let emitChange: (state: AppStateStatus) => void = () => undefined;
    const remove = jest.fn();

    beforeEach(() => {
        remove.mockClear();
        jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
            emitChange = listener as (state: AppStateStatus) => void;
            return { remove };
        });
    });

    afterEach(() => jest.restoreAllMocks());

    it('calls back when the app becomes active again, not when it leaves', () => {
        const onResume = jest.fn();
        renderHook(() => useAppResume(onResume));
        emitChange('background');
        expect(onResume).not.toHaveBeenCalled();
        emitChange('active');
        expect(onResume).toHaveBeenCalledTimes(1);
    });

    it('stops listening when unmounted', () => {
        const { unmount } = renderHook(() => useAppResume(jest.fn()));
        unmount();
        expect(remove).toHaveBeenCalled();
    });
});
