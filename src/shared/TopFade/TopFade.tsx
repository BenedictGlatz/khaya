import React, { useContext, useId } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { useTheme } from '@theme/ThemeContext';
import { TOP_FADE_HEIGHT } from '@core/constants';


/**
 * A short gradient just below the status bar: from the background colour to
 * transparent. Content scrolled upwards then fades out instead of being cut off
 * at a hard edge. Each screen draws its own, as the last child of its full-screen
 * root, so it moves with the screen in a swipe, and a screen whose header runs up
 * to the edge (the shopping list) simply leaves it out. It lets every touch through.
 * @returns The fade overlay
 */
export default function TopFade(): ReactElement {
    const { colors } = useTheme();
    // Read without demanding a provider, so a screen renders in a test without one too.
    // An id of its own: on the web the same one in a screen hidden below this one would be taken and draw nothing.
    const gradientId = `top-fade-${useId().replace(/[^\w-]/g, '')}`;
    const statusBarHeight = useContext(SafeAreaInsetsContext)?.top ?? 0;

    return (
        <View
            testID="top-fade"
            pointerEvents="none"
            style={[styles.overlay, { top: statusBarHeight }]}
        >
            <Svg width="100%" height={TOP_FADE_HEIGHT}>
                <Defs>
                    <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
                        <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
                    </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height={TOP_FADE_HEIGHT} fill={`url(#${gradientId})`} />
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
});
