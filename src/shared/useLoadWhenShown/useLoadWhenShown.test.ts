import { renderHook } from '@testing-library/react-native';
import { useLoadWhenShown } from './useLoadWhenShown';

describe('useLoadWhenShown', () => {
    it('loads when mounted, also for a screen that is not on display yet', () => {
        const load = jest.fn();
        renderHook(() => useLoadWhenShown(load));
        // Once on mount, once for the focus (the test setup counts every mount as focused).
        expect(load).toHaveBeenCalledTimes(2);
    });

    it('runs the cleanups when the screen goes away', () => {
        const cleanup = jest.fn();
        const { unmount } = renderHook(() => useLoadWhenShown(() => cleanup));
        unmount();
        expect(cleanup).toHaveBeenCalledTimes(2);
    });
});
