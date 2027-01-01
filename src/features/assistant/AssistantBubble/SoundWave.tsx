import React, { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '@shared/useReducedMotion';

const BARS = [0.5, 0.9, 0.35, 0.7, 1, 0.45, 0.8, 0.6, 0.3];
const BAR_HEIGHT = 26;
const LOW = 0.25;
const SWING_MS = 420;

/**
 * Moving bars: the chameleon listens.
 * @param props - Component props
 * @param props.color - The bars' colour
 * @returns The wave
 */
const SoundWave = ({ color }: { color: string }): ReactElement => {
    const swing = useRef(new Animated.Value(0)).current;
    const reducedMotion = useReducedMotion();
    useEffect(() => {
        if (reducedMotion) return undefined;
        const step = (toValue: number) => Animated.timing(swing, { toValue, duration: SWING_MS, easing: Easing.inOut(Easing.sin), useNativeDriver: false });
        const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
        loop.start();
        return () => loop.stop();
    }, [reducedMotion, swing]);
    return (
        <View style={styles.wave} testID="assistant-wave">
            {BARS.map((height, index) => (
                <Animated.View
                    key={height}
                    style={[styles.bar, {
                        backgroundColor: color,
                        transform: [{ scaleY: swing.interpolate({ inputRange: [0, 1], outputRange: index % 2 === 0 ? [height, LOW] : [LOW, height] }) }],
                    }]}
                />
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
        height: BAR_HEIGHT,
        borderRadius: 3,
    },
});

export default SoundWave;
