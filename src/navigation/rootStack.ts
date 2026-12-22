import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';

/**
 * The root stack of the phone apps: the platform's own stack. The web has its own in
 * rootStack.web.ts, because the native stack switches screens there without any motion.
 */
export const RootStack = createNativeStackNavigator<RootStackParamList>();

/** What the navigator itself takes; the web's stack needs more (rootStack.web.ts). */
export const rootNavigatorProps = {};

/**
 * How the root stack's screens look and move: no header, on the page's colour, sliding in from the
 * right and back out (#378).
 * @param background - The page's colour
 * @param animated - False where a screen should just be there, such as the tabs, or less motion is asked for
 * @returns The options for the navigator or one of its screens
 */
export const rootScreenOptions = (background: string, animated: boolean): NativeStackNavigationOptions => ({
    headerShown: false,
    contentStyle: { backgroundColor: background },
    animation: animated ? 'slide_from_right' : 'none',
});
