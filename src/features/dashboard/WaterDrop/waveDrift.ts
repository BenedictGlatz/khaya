import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import type { ViewStyle } from 'react-native';

/** The style that makes a wave drift; for an Animated.View. */
export type WaveDriftStyle = Animated.WithAnimatedValue<ViewStyle>;

/**
 * Runs from 0 to 1 over and over (iOS, Android), always from the start when switched on. It runs on
 * the native side, so it costs JavaScript nothing. The web lets the browser do this in WaterDrop.web.tsx.
 * @param periodMs - How long one round takes
 * @param enabled - Off while nothing should move, and where less motion is asked for
 * @returns The value to derive movements from
 */
export const useLoop = (periodMs: number, enabled: boolean): Animated.Value => {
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
    return way;
};

/**
 * Lets a wave drift sideways by one wavelength over and over, which looks endless.
 * @param distance - One wavelength in points; negative drifts to the left
 * @param periodMs - How long that takes
 * @param enabled - Off where less motion is asked for
 * @returns The wave's style
 */
export const useWaveDrift = (distance: number, periodMs: number, enabled: boolean): WaveDriftStyle => {
    const way = useLoop(periodMs, enabled);
    return { transform: [{ translateX: way.interpolate({ inputRange: [0, 1], outputRange: [0, distance] }) }] };
};
