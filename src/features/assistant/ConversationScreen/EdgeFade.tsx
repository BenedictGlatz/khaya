import React, { useId } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { TOP_FADE_HEIGHT } from '@core/constants';
import { useTheme } from '@theme/ThemeContext';

/** Props of {@link EdgeFade}. */
export interface EdgeFadeProps {
    /** The edge of the list it lies at. */
    edge: 'top' | 'bottom';
}

/**
 * Lets a list fade out below the page's title or above its field, which both stand still. Lies over the list.
 * @param props - Component props, see {@link EdgeFadeProps}
 * @returns The fade
 */
const EdgeFade = ({ edge }: EdgeFadeProps): ReactElement => {
    const { colors } = useTheme();
    // An id of its own: on the web the same one in a page hidden below this one would be taken and draw nothing.
    const fadeId = `edge-fade-${useId().replace(/\W/g, '')}`;
    const isTop = edge === 'top';
    return (
        <View style={[styles.fade, isTop ? styles.top : styles.bottom]} pointerEvents="none">
            <Svg width="100%" height={TOP_FADE_HEIGHT}>
                <Defs>
                    <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={colors.background} stopOpacity={isTop ? 1 : 0} />
                        <Stop offset="1" stopColor={colors.background} stopOpacity={isTop ? 0 : 1} />
                    </LinearGradient>
                </Defs>
                <Rect width="100%" height={TOP_FADE_HEIGHT} fill={`url(#${fadeId})`} />
            </Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    fade: { position: 'absolute', left: 0, right: 0, height: TOP_FADE_HEIGHT },
    top: { top: 0 },
    bottom: { bottom: 0 },
});

export default EdgeFade;
