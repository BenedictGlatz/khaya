import { StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';
import type { WaveDriftStyle } from './waveDrift';

/**
 * Lets a wave drift sideways by one wavelength over and over (web), as a CSS animation: the browser
 * moves it by itself, so a resting Start page still runs no JavaScript for it.
 * @param distance - One wavelength in points; negative drifts to the left
 * @param periodMs - How long that takes
 * @param enabled - Off where less motion is asked for
 * @returns The wave's style
 */
export const useWaveDrift = (distance: number, periodMs: number, enabled: boolean): WaveDriftStyle => {
    if (!enabled) return {};
    // Style properties only react-native-web knows, hence the cast; keyframes need StyleSheet.create.
    const drift = {
        animationKeyframes: [{ from: { transform: 'translateX(0px)' }, to: { transform: `translateX(${distance}px)` } }],
        animationDuration: `${periodMs}ms`,
        animationIterationCount: 'infinite',
        animationTimingFunction: 'linear',
    } as unknown as ViewStyle;
    return StyleSheet.create({ drift }).drift as WaveDriftStyle;
};
