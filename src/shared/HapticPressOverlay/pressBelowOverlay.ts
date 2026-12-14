import { Platform } from 'react-native';

/**
 * The press handler of a row or button that a {@link HapticPressOverlay} lies on.
 * On iOS and Android the row handles taps and long presses itself (the overlay
 * renders nothing there). On the web the overlay handles them, and it lets the
 * touches through to the page, so the list can scroll and the tab pager can
 * follow a sideways swipe; the row must therefore not react a second time.
 * @param handler - The row's handler, such as its onPress
 * @returns The handler on native, nothing on the web
 */
export const pressBelowOverlay = <Handler>(handler: Handler): Handler | undefined =>
    (Platform.OS === 'web' ? undefined : handler);
