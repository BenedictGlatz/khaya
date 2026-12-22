import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import type { ViewStyle } from 'react-native';

/** The style that makes a wave drift; for an Animated.View. */
export type WaveDriftStyle = Animated.WithAnimatedValue<ViewStyle>;

/**
 * Lets a wave drift sideways by one wavelength over and over, which looks endless (iOS, Android).
 * It runs on the native side, so it costs JavaScript nothing. The web draws its waves in DropWater.web.tsx.
 * @param distance - One wavelength in points; negative drifts to the left
 * @param periodMs - How long that takes
 * @param enabled - Off where less motion is asked for
 * @returns The wave's style
 */
export const useWaveDrift = (distance: number, periodMs: number, enabled: boolean): WaveDriftStyle => {
    const way = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        if (!enabled) return undefined;
        const loop = Animated.loop(Animated.timing(way, { toValue: 1, duration: periodMs, easing: Easing.linear, useNativeDriver: true }));
        loop.start();
        return () => {
            loop.stop();
            way.setValue(0);
        };
    }, [way, periodMs, enabled]);
    return { transform: [{ translateX: way.interpolate({ inputRange: [0, 1], outputRange: [0, distance] }) }] };
};
