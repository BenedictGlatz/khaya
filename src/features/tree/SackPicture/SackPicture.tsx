import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { SackBack, SackFront } from '../SeedChoice/Sack';

// The sack's drawing is this much higher than wide.
const HEIGHT_PER_WIDTH = 300 / 279;
const ALL_LIGHTS = { moon: 1, curl: 1, lantern: 1 } as const;

/**
 * The tied sack with the three seeds in it, as a still picture (#563).
 * @param props - Component props
 * @param props.width - How wide
 * @returns The drawing
 */
const SackPicture = ({ width }: { width: number }): ReactElement => (
    <View style={[styles.sack, { width, height: width * HEIGHT_PER_WIDTH }]} pointerEvents="none">
        <SackBack neck={0} />
        <SackFront neck={0} loop={0} lights={ALL_LIGHTS} />
    </View>
);

const styles = StyleSheet.create({ sack: { overflow: 'visible' } });

export default SackPicture;
