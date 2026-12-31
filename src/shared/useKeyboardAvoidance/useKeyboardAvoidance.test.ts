import { Keyboard, Platform } from 'react-native';
import type { KeyboardEvent, KeyboardEventName } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useKeyboardAvoidance } from './useKeyboardAvoidance';

describe('useKeyboardAvoidance', () => {
    const originalOS = Platform.OS;
    let listeners: Partial<Record<KeyboardEventName, () => void>>;

    beforeEach(() => {
        listeners = {};
        jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
        jest.spyOn(Keyboard, 'addListener').mockImplementation((name, handler) => {
            listeners[name] = () => handler({} as KeyboardEvent);
            return { remove: () => { delete listeners[name]; } } as unknown as ReturnType<typeof Keyboard.addListener>;
        });
    });

    afterEach(() => {
        Platform.OS = originalOS;
        jest.restoreAllMocks();
    });

    it('lifts the content on Android only while the keyboard is open', () => {
        Platform.OS = 'android';
        const { result } = renderHook(() => useKeyboardAvoidance(true));
        expect(result.current).toEqual({ behavior: 'padding', enabled: false });

        act(() => listeners.keyboardDidShow?.());
        expect(result.current).toEqual({ behavior: 'padding', enabled: true });

        act(() => listeners.keyboardDidHide?.());
        expect(result.current).toEqual({ behavior: 'padding', enabled: false });
    });

    it('stops listening when it unmounts', () => {
        Platform.OS = 'android';
        const { unmount } = renderHook(() => useKeyboardAvoidance(true));
        expect(Object.keys(listeners)).toHaveLength(2);
        unmount();
        expect(Object.keys(listeners)).toHaveLength(0);
    });

    it('leaves the keyboard to KeyboardAvoidingView on iOS', () => {
        Platform.OS = 'ios';
        const { result } = renderHook(() => useKeyboardAvoidance(true));
        expect(result.current).toEqual({ behavior: 'padding', enabled: true });
    });

    it('does nothing on the web or without a text field', () => {
        Platform.OS = 'web';
        expect(renderHook(() => useKeyboardAvoidance(true)).result.current.behavior).toBeUndefined();
        Platform.OS = 'android';
        expect(renderHook(() => useKeyboardAvoidance(false)).result.current.behavior).toBeUndefined();
        expect(listeners).toEqual({});
    });
});
