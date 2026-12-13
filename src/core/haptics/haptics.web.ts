/**
 * Haptic feedback in the browser. Native is haptics.ts.
 *
 * Android browsers have `navigator.vibrate`. Safari has no vibration API; on the
 * iPhone the tick comes from a real switch under the finger instead
 * (`@shared/HapticSwitch`), because Safari only plays it for a real tap, not for
 * a click made by code (WebKit bug 285120).
 */

// Long enough to be felt, short enough to read as a tap rather than a buzz.
const VIBRATION_MS = 10;

/**
 * A short tap felt in the hand, for a small confirmed action such as ticking
 * off a meal. Does nothing in browsers without a vibration API.
 */
export const tapFeedback = (): void => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(VIBRATION_MS);
    }
};
