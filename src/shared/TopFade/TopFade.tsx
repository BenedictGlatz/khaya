import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { useTopFadeHidden } from './topFadeStore';

const GRADIENT_ID = 'top-fade-gradient';

/**
 * A short gradient laid over every screen, just below the status bar: from the
 * background colour to transparent. Content scrolled upwards then fades out
 * instead of being cut off at a hard edge. It lets every touch through.
 * @returns The fade overlay
 */
export default function TopFade(): ReactElement {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    // A screen with a coloured header up to the edge hides it while that header shows.
    const hidden = useTopFadeHidden();

    return (
        <View
            testID="top-fade"
            pointerEvents="none"
            style={[styles.overlay, { top: insets.top }, hidden ? styles.hidden : null]}
        >
            <Svg width="100%" height={TOP_FADE_HEIGHT}>
                <Defs>
                    <LinearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
                        <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
                    </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height={TOP_FADE_HEIGHT} fill={`url(#${GRADIENT_ID})`} />
            </Svg>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: TOP_FADE_HEIGHT,
    },
    hidden: {
        opacity: 0,
    },
});
