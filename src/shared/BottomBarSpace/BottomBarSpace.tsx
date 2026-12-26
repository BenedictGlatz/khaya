import React, { useContext, useId } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { heightOfBarArea } from '@shared/BottomNav/barSpace';
import { useTheme } from '@theme/ThemeContext';

/** Props of {@link BottomBarSpace}. */
export interface BottomBarSpaceProps {
    /** Whether scrolled content fades out above the bar; off where buttons stand right above it. Defaults to true. */
    fade?: boolean;
    /** How strong the fade is, while a swipe moves between pages with and without one. Defaults to 1. */
    fadeOpacity?: Animated.AnimatedInterpolation<number>;
}

/**
 * The room a page leaves at its bottom for the bottom bar, which floats above all pages (ADR 0043),
 * with the fade in which scrolled content ends. The last thing in the page's column. It has no colour of its own:
 * the shadow of a button right above it falls into it.
 * @param props - Component props, see {@link BottomBarSpaceProps}
 * @returns The empty space
 */
const BottomBarSpace = ({ fade = true, fadeOpacity }: BottomBarSpaceProps): ReactElement => {
    const { colors } = useTheme();
    const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
    // An id of its own: on the web the same one in a page hidden below this one would be taken and draw nothing.
    const fadeId = `bottom-fade-${useId().replace(/[^\w-]/g, '')}`;

    return (
        <View testID="bottom-bar-space" style={{ height: heightOfBarArea(bottomInset) }}>
            {fade ? (
                <Animated.View pointerEvents="none" style={[styles.fade, fadeOpacity ? { opacity: fadeOpacity } : null]}>
                    <Svg width="100%" height={TOP_FADE_HEIGHT}>
                        <Defs>
                            <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
                                <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
                            </LinearGradient>
                        </Defs>
                        <Rect x="0" y="0" width="100%" height={TOP_FADE_HEIGHT} fill={`url(#${fadeId})`} />
                    </Svg>
                </Animated.View>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    fade: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: -TOP_FADE_HEIGHT,
        height: TOP_FADE_HEIGHT,
    },
});

export default BottomBarSpace;
