import { act, renderHook } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { useSelection } from './useSelection';

describe('useSelection', () => {
    it('starts with nothing chosen', () => {
        const { result } = renderHook(() => useSelection());
        expect(result.current.selecting).toBe(false);
        expect(result.current.count).toBe(0);
    });

    it('chooses and lets go of items, staying open when none is left', () => {
        const { result } = renderHook(() => useSelection());
        act(() => result.current.toggle(3));
        expect(result.current.selecting).toBe(true);
        expect(result.current.isSelected(3)).toBe(true);
        act(() => result.current.toggle(5));
        expect(result.current.count).toBe(2);
        act(() => result.current.toggle(3));
        act(() => result.current.toggle(5));
        expect(result.current.count).toBe(0);
        expect(result.current.selecting).toBe(true);
        act(() => result.current.clear());
        expect(result.current.selecting).toBe(false);
    });

    it('tells none, some and all apart, and toggles all of the given ids', () => {
        const { result } = renderHook(() => useSelection());
        const shown = [1, 2, 3];
        expect(result.current.stateOf(shown)).toBe('none');
        act(() => result.current.toggle(2));
        expect(result.current.stateOf(shown)).toBe('some');
        act(() => result.current.toggleAll(shown));
        expect(result.current.stateOf(shown)).toBe('all');
        // An item chosen outside the shown ones (search) is kept either way.
        act(() => result.current.toggle(9));
        act(() => result.current.toggleAll(shown));
        expect(result.current.stateOf(shown)).toBe('none');
        expect([...result.current.selectedIds]).toEqual([9]);
        expect(result.current.selecting).toBe(true);
        expect(result.current.stateOf([])).toBe('none');
    });

    it('chooses all given ids and clears them again', () => {
        const { result } = renderHook(() => useSelection());
        act(() => result.current.toggle(1));
        act(() => result.current.selectAll([1, 2, 3]));
        expect([...result.current.selectedIds]).toEqual([1, 2, 3]);
        act(() => result.current.clear());
        expect(result.current.count).toBe(0);
    });

    it('ends the selection on Android back while choosing', () => {
        const listeners: (() => boolean | null | undefined)[] = [];
        const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
            listeners.push(handler);
            return { remove: jest.fn() };
        });
        const { result } = renderHook(() => useSelection());
        expect(listeners).toHaveLength(0);
        act(() => result.current.toggle(4));
        let handled: boolean | null | undefined = false;
        act(() => {
            handled = listeners[0]?.();
        });
        expect(handled).toBe(true);
        expect(result.current.selecting).toBe(false);
        spy.mockRestore();
    });
});
