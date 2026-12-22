import { Animated, Easing } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import type { StackCardStyleInterpolator, StackNavigationOptions } from '@react-navigation/stack';
import { SCREEN_SLIDE_MS } from '@core/constants';
import { coveredShift, exitSide, resetSlide } from './slideDirection';
import type { RootStackParamList } from './types';

/** The root stack of the web app: drawn in JavaScript, so its screens can slide (#378). */
export const RootStack = createStackNavigator<RootStackParamList>();

const SLIDE = { animation: 'timing', config: { duration: SCREEN_SLIDE_MS, easing: Easing.out(Easing.cubic) } } as const;

/** What the navigator itself takes, see rootStack.ts. */
export const rootNavigatorProps = {
    screenListeners: { transitionEnd: resetSlide },
} as const;

// A screen comes in from the right. It leaves, and the screen below comes back, on the sides slideDirection.ts says.
const slideSideways: StackCardStyleInterpolator = ({ current, next, layouts: { screen } }) => {
    const ownShift = Animated.multiply(current.progress.interpolate({ inputRange: [0, 1], outputRange: [screen.width, 0] }), exitSide);
    const shift = next
        ? Animated.add(ownShift, Animated.multiply(next.progress.interpolate({ inputRange: [0, 1], outputRange: [0, screen.width] }), coveredShift))
        : ownShift;
    return { cardStyle: { transform: [{ translateX: shift }] } };
};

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
    cardStyleInterpolator: slideSideways,
    transitionSpec: { open: SLIDE, close: SLIDE },
    // The browser and the pager have swipes of their own.
    gestureEnabled: false,
});
