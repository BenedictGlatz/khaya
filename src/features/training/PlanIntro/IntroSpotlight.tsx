import React, { useEffect, useId, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect as SvgRect, Stop } from 'react-native-svg';
import { useReducedMotion } from '@shared/useReducedMotion';
import { useTheme } from '@theme/ThemeContext';
import type { Rect } from './useTargetRect';

// The same on all sides: from the target to the ring, and the ring itself.
const GAP = 6;
const RING = 3;
const PULSE = 6;
const PULSE_MS = 700;
const PULSE_PAUSE_MS = 1100;
const PULSE_OPACITY = 0.38;
// The page under it: dimmed, and below fading to one plain colour, so that nothing lies behind the words.
const DIM = { dark: 'rgba(0,0,0,0.66)', light: 'rgba(56,51,43,0.78)' } as const;
const GROUND = { dark: '#0B0A09', light: '#38332B' } as const;
const FADE_HEIGHT = 110;

/** Props of {@link IntroSpotlight}. */
export interface IntroSpotlightProps {
    /** What stays bright, or null while it is not found yet. */
    target: Rect | null;
    /** The corners of the target. */
    radius: number;
    width: number;
    height: number;
    /** From where down the page fades out; null when the target is down there. */
    fadeFrom: number | null;
}

const grown = ({ x, y, width, height }: Rect, by: number): Rect => ({ x: x - by, y: y - by, width: width + 2 * by, height: height + 2 * by });
const roundedRect = ({ x, y, width, height }: Rect, r: number): string =>
    `M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - width}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - height}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/**
 * Dims the screen but for one thing, with a ring around it that swells now and then.
 * @param props - Component props, see {@link IntroSpotlightProps}
 * @returns The drawing, which lets every touch through
 */
const IntroSpotlight = ({ target, radius, width, height, fadeFrom }: IntroSpotlightProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const theme = isDarkMode ? 'dark' : 'light';
    const isStill = useReducedMotion();
    // An id of its own: on the web the same one in another drawing would be taken.
    const gradientId = `intro-fade-${useId().replace(/[^\w-]/g, '')}`;
    const pulse = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        if (isStill) return undefined;
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(pulse, { toValue: 1, duration: PULSE_MS / 2, delay: PULSE_PAUSE_MS, useNativeDriver: false }),
            Animated.timing(pulse, { toValue: 0, duration: PULSE_MS, useNativeDriver: false }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [pulse, isStill]);

    // As round as the target can be: a pill stays one.
    const corner = target ? Math.min(radius, target.height / 2) : 0;
    const boxOf = (rect: Rect): { left: number; top: number; width: number; height: number } => ({ left: rect.x, top: rect.y, width: rect.width, height: rect.height });
    return (
        <View style={styles.all}>
            <Svg width={width} height={height} style={StyleSheet.absoluteFill} aria-hidden>
                <Defs>
                    <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={GROUND[theme]} stopOpacity={0} />
                        <Stop offset="1" stopColor={GROUND[theme]} stopOpacity={1} />
                    </LinearGradient>
                </Defs>
                <Path d={`M0 0H${width}V${height}H0Z${target ? roundedRect(grown(target, GAP), corner + GAP) : ''}`} fill={DIM[theme]} fillRule="evenodd" />
                {fadeFrom === null ? null : (
                    <>
                        <SvgRect x={0} y={fadeFrom} width={width} height={FADE_HEIGHT} fill={`url(#${gradientId})`} />
                        <SvgRect x={0} y={fadeFrom + FADE_HEIGHT} width={width} height={Math.max(0, height - fadeFrom - FADE_HEIGHT)} fill={GROUND[theme]} />
                    </>
                )}
            </Svg>
            {target ? (
                <>
                    <Animated.View
                        style={[styles.ring, boxOf(grown(target, GAP + RING + PULSE)), {
                            borderRadius: corner + GAP + RING + PULSE, borderWidth: PULSE, borderColor: colors.primary,
                            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, PULSE_OPACITY] }),
                        }]}
                    />
                    <View style={[styles.ring, boxOf(grown(target, GAP + RING)), { borderRadius: corner + GAP + RING, borderWidth: RING, borderColor: colors.primary }]} testID="intro-ring" />
                </>
            ) : null}
        </View>
    );
};

const styles = StyleSheet.create({
    all: { ...StyleSheet.absoluteFillObject, pointerEvents: 'none' },
    ring: { position: 'absolute' },
});

export default IntroSpotlight;
