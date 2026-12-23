import { useMemo } from 'react';
import type { Animated } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { TAB_ROUTES } from '@shared/BottomNav';
import { shownShareValue } from '@shared/pageTint';

/**
 * The colour of the shopping list's header and of its strip under the status
 * bar: the accent while the list is the page on display, blending into the
 * page's background as a swipe moves it away, in step with the strip iOS
 * draws under the status bar, so both look the same mid-swipe.
 *
 * An animated colour, for an `Animated.View`: it follows the swipe frame by
 * frame without drawing the header again, which made the swipe lag (#347).
 * @returns The colour, interpolated from how much of the list is shown
 */
export const useHeroColor = (): Animated.AnimatedInterpolation<string> => {
    const { colors } = useTheme();
    return useMemo(
        () => shownShareValue(TAB_ROUTES.pantry).interpolate({
            inputRange: [0, 1],
            outputRange: [colors.background, colors.primary],
        }),
        [colors.background, colors.primary],
    );
};
