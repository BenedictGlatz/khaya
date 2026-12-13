/**
 * Haptic feedback in the browser. Native is haptics.ts.
 *
 * Android browsers have `navigator.vibrate`. Safari has no vibration API at all,
 * but since iOS 18 it gives a haptic tick when a switch-style checkbox
 * (`<input type="checkbox" switch>`) is toggled, also when that happens through
 * a click on its label. A hidden one is created, clicked and removed.
 */

// Long enough to be felt, short enough to read as a tap rather than a buzz.
const VIBRATION_MS = 10;

/**
 * A short tap felt in the hand, for a small confirmed action such as ticking
 * off a meal. Does nothing in browsers that offer neither way.
 */
export const tapFeedback = (): void => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(VIBRATION_MS);
        return;
    }
    if (typeof document === 'undefined') return;

    const label = document.createElement('label');
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.setAttribute('switch', '');
    label.appendChild(toggle);
    label.style.display = 'none';
    document.body.appendChild(label);
    label.click();
    label.remove();
};
