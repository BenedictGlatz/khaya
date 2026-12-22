import React, { useCallback, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useReducedMotion } from '@shared/useReducedMotion';
import { BREATH_MS, BREATH_NARROWER, BREATH_TALLER } from './breath';
import type { BreathingProps } from './breath';

/**
 * A layer that breathes for as long as its page is shown (iOS, Android; the web has its own in
 * Breathing.web.tsx). The native side moves it, so it costs JavaScript nothing. With less motion
 * asked for it keeps still.
 * @param props - Component props, see {@link BreathingProps}
 * @returns The layer with its children
 */
const Breathing = ({ width, height, feet, children }: BreathingProps): ReactElement => {
    const reducedMotion = useReducedMotion();
    const breath = useRef(new Animated.Value(0)).current;
    useFocusEffect(useCallback(() => {
        if (reducedMotion) return undefined;
        const half = (toValue: number): Animated.CompositeAnimation =>
            Animated.timing(breath, { toValue, duration: BREATH_MS / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
        const loop = Animated.loop(Animated.sequence([half(1), half(0)]));
        loop.start();
        return () => {
            loop.stop();
            breath.setValue(0);
        };
    }, [breath, reducedMotion]));
    const transform = [
        { scaleX: breath.interpolate({ inputRange: [0, 1], outputRange: [1, BREATH_NARROWER] }) },
        { scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [1, BREATH_TALLER] }) },
    ];
    return (
        <Animated.View style={[styles.layer, { width, height, transformOrigin: [feet.x, feet.y, 0], transform }]} pointerEvents="none">
            {children}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    layer: { position: 'absolute', left: 0, top: 0 },
});

export default Breathing;
