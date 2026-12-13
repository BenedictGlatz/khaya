import { useContext } from 'react';
import { Platform } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

/** Padding that keeps a full-screen sheet clear of the status bar and the home indicator. */
export interface SheetInsets {
    paddingTop: number;
    paddingBottom: number;
}

/**
 * The padding a full-screen `Modal` sheet needs on this platform.
 *
 * On iOS the sheets open as a page sheet, which iOS already places below the
 * status bar, so they need none. On Android (edge to edge) and on web (the
 * iPhone home-screen app) the sheet covers the whole screen: without this its
 * header slides under the status bar, where the close button cannot be tapped.
 *
 * Read through the context rather than `useSafeAreaInsets()`, which throws
 * outside a `SafeAreaProvider` (as in component tests); there it is no padding.
 * @returns Top and bottom padding in points
 */
export default function useSheetInsets(): SheetInsets {
    const insets = useContext(SafeAreaInsetsContext);
    if (Platform.OS === 'ios' || insets === null) {
        return { paddingTop: 0, paddingBottom: 0 };
    }
    return { paddingTop: insets.top, paddingBottom: insets.bottom };
}
