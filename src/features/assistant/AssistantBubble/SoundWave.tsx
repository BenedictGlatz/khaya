import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { MOTION, swingSince } from '@features/assistant/assistantMotion';
import { useReducedMotion } from '@shared/useReducedMotion';

const BARS = [0.5, 0.9, 0.35, 0.7, 1, 0.45, 0.8, 0.6, 0.3];
const BAR_HEIGHT = 26;
// Each bar starts somewhere else in its swing.
const APART_MS = 130;

/**
 * Moving bars: the chameleon listens.
 * @param props - Component props
 * @param props.color - The bars' colour
 * @returns The wave
 */
const SoundWave = ({ color }: { color: string }): ReactElement => {
    const reducedMotion = useReducedMotion();
    return (
        <View style={styles.wave} testID="assistant-wave">
            {BARS.map((height, index) => (
                <View key={height} style={[styles.bar, { height: BAR_HEIGHT * height, backgroundColor: color }, reducedMotion ? null : [MOTION.swings, swingSince(index * APART_MS)]]} />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    wave: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        height: BAR_HEIGHT,
    },
    bar: {
        width: 6,
        borderRadius: 3,
    },
});

export default SoundWave;
