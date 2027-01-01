import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@theme/ThemeContext';
import { SackBack, SackFront } from '../SeedChoice/Sack';

// The sack's drawing is this much higher than wide.
const HEIGHT_PER_WIDTH = 300 / 279;
// The drawing's shadow is nearly black, made for the dark theme; on a light card it is only a hint.
const LIGHT_SHADOW = 0.14;
const ALL_LIGHTS = { moon: 1, curl: 1, lantern: 1 } as const;

/**
 * The tied sack with the three seeds in it, as a still picture (#563).
 * @param props - Component props
 * @param props.width - How wide
 * @returns The drawing
 */
const SackPicture = ({ width }: { width: number }): ReactElement => {
    const { isDarkMode } = useTheme();
    return (
        <View style={[styles.sack, { width, height: width * HEIGHT_PER_WIDTH }]} pointerEvents="none">
            <SackBack neck={0} shadow={isDarkMode ? 1 : LIGHT_SHADOW} />
            <SackFront neck={0} loop={0} lights={ALL_LIGHTS} />
        </View>
    );
};

const styles = StyleSheet.create({ sack: { overflow: 'visible' } });

export default SackPicture;
