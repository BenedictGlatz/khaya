import React, { useId } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@theme/ThemeContext';

// The content of a page starts right below it, so that nothing is faded before it is scrolled.
const HEIGHT = 11;

/**
 * Lets what is scrolled up under the sheet's tabs fade out instead of being cut off. Drawn after the list, and over it.
 * @returns The fade
 */
const TopEdgeFade = (): ReactElement => {
    const { colors } = useTheme();
    // An id of its own: on the web the same one in another page would be taken and draw nothing.
    const gradientId = `edge-fade-${useId().replace(/[^\w-]/g, '')}`;
    return (
        <Svg width="100%" height={HEIGHT} style={styles.fade} aria-hidden>
            <Defs>
                <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={colors.surface} stopOpacity={1} />
                    <Stop offset="1" stopColor={colors.surface} stopOpacity={0} />
                </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height={HEIGHT} fill={`url(#${gradientId})`} />
        </Svg>
    );
};

const styles = StyleSheet.create({
    fade: { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: 'none' },
});

export default TopEdgeFade;
