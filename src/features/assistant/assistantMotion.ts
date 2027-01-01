// The chameleon's own movements (#559), drawn by the browser instead of by JavaScript. Opening the microphone holds
// up the page for a moment, on an iPhone longest; what the browser moves by itself goes on meanwhile.
import { Platform, StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';

/** How long the chameleon takes to grow, and the bubble to come out of its tail. */
const GROW_MS = 240;
const SWING_MS = 420;
const SPRINGY = 'cubic-bezier(0.3, 1.4, 0.5, 1)';
const LONGEST_WAIT_MS = 120;

// React Native's types do not know these styles, which only the web has. The native app shows the end at once.
const onWeb = (style: Record<string, unknown>): ViewStyle => (Platform.OS === 'web' ? style as ViewStyle : {});

/** Styles that move by themselves. */
export const MOTION = StyleSheet.create({
    /** For what changes its `transform`. */
    grows: onWeb({ transitionProperty: 'transform', transitionDuration: `${GROW_MS}ms`, transitionTimingFunction: SPRINGY }),
    /** For the bubble, when it opens. */
    pops: onWeb({
        animationKeyframes: { from: { opacity: 0, transform: 'scale(0.3)' }, to: { opacity: 1, transform: 'scale(1)' } },
        animationDuration: `${GROW_MS}ms`, animationTimingFunction: SPRINGY,
    }),
    /** For the darkening behind it. */
    fades: onWeb({ animationKeyframes: { from: { opacity: 0 }, to: { opacity: 1 } }, animationDuration: `${GROW_MS}ms` }),
    /** For the bars of the sound wave. */
    swings: onWeb({
        animationKeyframes: { from: { transform: 'scaleY(1)' }, to: { transform: 'scaleY(0.3)' } },
        animationDuration: `${SWING_MS}ms`, animationTimingFunction: 'ease-in-out', animationIterationCount: 'infinite', animationDirection: 'alternate',
    }),
});

/**
 * The swing of a bar that began some time ago, so that not all go up at once.
 * @param ms - How long ago
 * @returns Its style
 */
export const swingSince = (ms: number): ViewStyle => onWeb({ animationDelay: `-${ms}ms` });

/**
 * Waits until what was just changed can be seen, so that work that holds up the page starts after it. Short enough for
 * the browser to still count what follows as part of the tap.
 * @returns Resolves with the second frame, or after a moment where no frames are drawn
 */
export const afterPaint = (): Promise<void> => new Promise(resolve => {
    const timer = setTimeout(resolve, LONGEST_WAIT_MS);
    requestAnimationFrame(() => requestAnimationFrame(() => {
        clearTimeout(timer);
        resolve();
    }));
});
