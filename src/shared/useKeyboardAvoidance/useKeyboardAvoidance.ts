import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** The props a `KeyboardAvoidingView` inside a modal takes. */
export interface KeyboardAvoidance {
    behavior: 'padding' | undefined;
    enabled: boolean;
}

/**
 * How a `KeyboardAvoidingView` in a modal keeps its content above the keyboard.
 *
 * On Android a modal is drawn edge to edge, so its window does not shrink for the
 * keyboard and the content has to be lifted as on iOS (#522). There it may only be
 * lifted while the keyboard is open: the event that says it closed gives a screen
 * height without the system bars, from which `KeyboardAvoidingView` would keep a gap
 * at the bottom. The web needs nothing, since the browser moves the page itself.
 * @param avoidKeyboard - Whether the modal has a text field
 * @returns Props to spread on the `KeyboardAvoidingView`
 */
export const useKeyboardAvoidance = (avoidKeyboard: boolean): KeyboardAvoidance => {
    const isAndroid = Platform.OS === 'android';
    const [isOpen, setIsOpen] = useState(() => isAndroid && Keyboard.isVisible());

    useEffect(() => {
        if (!isAndroid || !avoidKeyboard) return undefined;
        const shown = Keyboard.addListener('keyboardDidShow', () => setIsOpen(true));
        const hidden = Keyboard.addListener('keyboardDidHide', () => setIsOpen(false));
        return () => {
            shown.remove();
            hidden.remove();
        };
    }, [isAndroid, avoidKeyboard]);

    if (!avoidKeyboard || Platform.OS === 'web') return { behavior: undefined, enabled: false };
    return { behavior: 'padding', enabled: isAndroid ? isOpen : true };
};
