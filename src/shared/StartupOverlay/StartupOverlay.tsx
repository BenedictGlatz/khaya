import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';
import { STARTUP_FADE_MS, STARTUP_MIN_VISIBLE_MS } from '@core/constants';
import StartupScreen from '@shared/StartupScreen';

/** Props of {@link StartupOverlay}. */
export interface StartupOverlayProps {
    /** Whether the app underneath is ready to be seen. */
    ready: boolean;
    /** Why the app could not start, or null. */
    errorMessage: string | null;
}

// How long the page or the app has been open, in ms: on the web counted from the page's start, so
// the time the HTML loading screen already showed counts too.
const millisecondsSinceOpen = (): number =>
    typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : 0;

/**
 * The loading screen laid over the app while it starts (#304). Once the app is ready it stays until
 * it has shown for {@link STARTUP_MIN_VISIBLE_MS} since the app opened, then fades out over
 * {@link STARTUP_FADE_MS} and goes away. So a quick start (the app opened again, its files
 * cached) shows a short, calm loading screen rather than a flash, and a slow one adds no wait.
 * @param props - Component props, see {@link StartupOverlayProps}
 * @returns The overlay, or nothing once it has faded out
 */
const StartupOverlay = ({ ready, errorMessage }: StartupOverlayProps): ReactElement | null => {
    const opacity = useRef(new Animated.Value(1)).current;
    const [fading, setFading] = useState(false);
    const [gone, setGone] = useState(false);

    useEffect(() => {
        if (!ready) return undefined;
        const wait = Math.max(0, STARTUP_MIN_VISIBLE_MS - millisecondsSinceOpen());
        const timer = setTimeout(() => {
            setFading(true);
            Animated.timing(opacity, {
                toValue: 0,
                duration: STARTUP_FADE_MS,
                useNativeDriver: Platform.OS !== 'web',
            }).start(() => setGone(true));
        }, wait);
        return () => clearTimeout(timer);
    }, [ready, opacity]);

    if (gone) return null;
    return (
        // While it fades, taps already reach the app underneath.
        <Animated.View style={[StyleSheet.absoluteFill, { opacity }]} pointerEvents={fading ? 'none' : 'auto'} testID="startup-overlay">
            <StartupScreen errorMessage={errorMessage} />
        </Animated.View>
    );
};

export default StartupOverlay;
