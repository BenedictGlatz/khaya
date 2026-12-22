import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Platform, StyleSheet } from 'react-native';
import { STARTUP_FADE_MS, STARTUP_MIN_VISIBLE_MS, STARTUP_TINT_MS } from '@core/constants';
import { loadAccentHue } from '@core/storage';
import { DEFAULT_ACCENT_HUE, deriveAccent, hueBetween } from '@theme/accent';
import type { AccentColors } from '@theme/accent';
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
 * cached) shows a short, calm loading screen rather than a flash.
 *
 * With an accent of the user's own, the chameleon first turns from the lime of the app icon to it
 * (#435), within that minimum where it fits. A slow start waits for it, {@link STARTUP_TINT_MS} at most.
 * @param props - Component props, see {@link StartupOverlayProps}
 * @returns The overlay, or nothing once it has faded out
 */
const StartupOverlay = ({ ready, errorMessage }: StartupOverlayProps): ReactElement | null => {
    const opacity = useRef(new Animated.Value(1)).current;
    const [accent, setAccent] = useState<AccentColors>();
    const [fading, setFading] = useState(false);
    const [gone, setGone] = useState(false);

    useEffect(() => {
        if (!ready) return undefined;
        let active = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const tint = new Animated.Value(0);

        const fadeOut = (): void => {
            setFading(true);
            Animated.timing(opacity, {
                toValue: 0,
                duration: STARTUP_FADE_MS,
                useNativeDriver: Platform.OS !== 'web',
            }).start(() => setGone(true));
        };
        // The saved accent can be read only now that the database is open.
        void loadAccentHue().then(hue => {
            if (!active) return;
            const hasOwnAccent = hue !== null && hue !== DEFAULT_ACCENT_HUE;
            if (hasOwnAccent) {
                tint.addListener(({ value }) => setAccent(deriveAccent(hueBetween(DEFAULT_ACCENT_HUE, hue, value), true)));
                Animated.timing(tint, { toValue: 1, duration: STARTUP_TINT_MS, useNativeDriver: false }).start();
            }
            timer = setTimeout(fadeOut, Math.max(hasOwnAccent ? STARTUP_TINT_MS : 0, STARTUP_MIN_VISIBLE_MS - millisecondsSinceOpen()));
        });
        return () => {
            active = false;
            tint.stopAnimation();
            tint.removeAllListeners();
            clearTimeout(timer);
        };
    }, [ready, opacity]);

    if (gone) return null;
    return (
        // While it fades, taps already reach the app underneath.
        <Animated.View style={[StyleSheet.absoluteFill, { opacity }]} pointerEvents={fading ? 'none' : 'auto'} testID="startup-overlay">
            <StartupScreen errorMessage={errorMessage} accent={accent} />
        </Animated.View>
    );
};

export default StartupOverlay;
