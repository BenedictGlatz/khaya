import { Easing } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import type { StackNavigationOptions } from '@react-navigation/stack';
import { SCREEN_SLIDE_MS } from '@core/constants';
import type { RootStackParamList } from './types';

/** The root stack of the web app: drawn in JavaScript, so its screens can slide (#378). */
export const RootStack = createStackNavigator<RootStackParamList>();

const SLIDE = { animation: 'timing', config: { duration: SCREEN_SLIDE_MS, easing: Easing.out(Easing.cubic) } } as const;

/**
 * How the root stack's screens look and move, see rootStack.ts.
 * @param background - The page's colour
 * @param animated - False where a screen should just be there, such as the tabs, or less motion is asked for
 * @returns The options for the navigator or one of its screens
 */
export const rootScreenOptions = (background: string, animated: boolean): StackNavigationOptions => ({
    headerShown: false,
    // As tall as the window: on the web a card otherwise grows with its content, and nothing scrolls.
    cardStyle: { flex: 1, backgroundColor: background },
    animation: animated ? 'slide_from_right' : 'none',
    transitionSpec: { open: SLIDE, close: SLIDE },
    // The browser and the pager have swipes of their own.
    gestureEnabled: false,
});
