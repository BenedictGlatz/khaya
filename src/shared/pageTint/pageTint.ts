import { useSyncExternalStore } from 'react';
import { Animated } from 'react-native';

/**
 * The colour iOS tints the strip under the status bar with, in the web app.
 *
 * Since iOS 26 the status bar of a web app sits on a soft edge effect that
 * iOS colours from the page's own background and `theme-color`, not from what
 * the app draws there. The page background is the app's dark default, so a
 * screen whose top is coloured (the shopping list's green header) got a dark
 * band fading into it. Such a screen sets the tint to its colour while shown.
 * Off the web there is no page, and this does nothing.
 *
 * Safari 26 reads that colour first from an opaque element fixed at the top
 * edge, and only then from the body; and it reads it again only when that top
 * element changes, not when a background changes on a page that never scrolls
 * (the app scrolls inside its own views). The tint first showed seconds late,
 * after a swipe (#303). So the tint is also an invisible strip fixed at the
 * top, replaced on every change: its background is opaque for Safari to read,
 * but clipped to its (absent) text, so it paints nothing and takes no taps.
 */

const THEME_COLOR_META = 'theme-color';
const STRIP_ATTRIBUTE = 'data-status-bar-tint';
// Safari skips a strip 10 px tall or less, or narrower than most of the screen.
const STRIP_STYLE = [
    'position:fixed',
    'top:0',
    'left:0',
    'right:0',
    'height:max(12px, env(safe-area-inset-top))',
    'z-index:2147483647',
    'pointer-events:none',
    'margin:0',
    'border:0',
    'padding:0',
    'color:transparent',
    '-webkit-background-clip:text',
    'background-clip:text',
].join(';');

/**
 * Puts a new strip of the colour at the top of the page, in place of the old
 * one, so Safari reads the colour again at once.
 * @param color - The strip's colour, or null for none
 */
const replaceStrip = (color: string | null): void => {
    for (const old of Array.from(document.querySelectorAll(`[${STRIP_ATTRIBUTE}]`))) old.remove();
    if (color === null || !document.body) return;
    const strip = document.createElement('div');
    strip.setAttribute(STRIP_ATTRIBUTE, '');
    strip.setAttribute('aria-hidden', 'true');
    strip.style.cssText = `${STRIP_STYLE};background-color:${color}`;
    document.body.appendChild(strip);
};

// The tint last put on the page. The tab bar calls setPageTint on every frame of a swipe,
// mostly with the colour already there; replacing the strip each time made the swipe lag (#347).
let lastPageTint: string | null | undefined;

/**
 * Tints the page under the status bar, or gives it back its own colour.
 * @param color - The colour to show there, or null for the page's default
 */
export const setPageTint = (color: string | null): void => {
    if (typeof document === 'undefined') return;
    if (color === lastPageTint) return;
    lastPageTint = color;
    const targets = [document.documentElement, document.body];
    for (const element of targets) {
        if (element) element.style.backgroundColor = color ?? '';
    }
    replaceStrip(color);

    let meta = document.querySelector<HTMLMetaElement>(`meta[name="${THEME_COLOR_META}"]`);
    if (color === null) {
        meta?.remove();
        return;
    }
    if (!meta) {
        meta = document.createElement('meta');
        meta.name = THEME_COLOR_META;
        document.head.appendChild(meta);
    }
    meta.content = color;
};

// ==================== TINTS OF THE TAB SCREENS ====================

// The tint each tab screen asks for while it is the shown page, by route name, and who listens.
// The tab bar applies the tint of the page the pager shows most of, so it changes as soon as a
// swipe passes halfway, not only once the page has settled (#243).
let routeTints: ReadonlyMap<string, string | null> = new Map();
const tintListeners = new Set<() => void>();

/**
 * Says which tint a tab screen wants under the status bar while it is shown.
 * @param routeName - The tab's route, e.g. 'Cart'
 * @param color - Its colour, or null for the page's default
 */
export const setRouteTint = (routeName: string, color: string | null): void => {
    if ((routeTints.get(routeName) ?? null) === color) return;
    const next = new Map(routeTints);
    next.set(routeName, color);
    routeTints = next;
    for (const listener of tintListeners) listener();
};

/**
 * Follows the tints the tab screens asked for.
 * @returns The tint of each route that set one
 */
export const useRouteTints = (): ReadonlyMap<string, string | null> => useSyncExternalStore(
    (listener) => {
        tintListeners.add(listener);
        return () => { tintListeners.delete(listener); };
    },
    () => routeTints,
);

// ==================== HOW MUCH OF EACH TAB IS SHOWN ====================

// How much of each tab page the pager shows, from 0 to 1, by route name: 1 for the settled
// page, and two shares that add up to 1 mid-swipe. A screen whose top is coloured (the
// shopping list's green header) blends that colour into the page's background by it, in
// step with the strip under the status bar, which blends the same way.
let shownShares: ReadonlyMap<string, number> = new Map();
const shareListeners = new Set<() => void>();

// The share of a page as the store holds it: all of it while no pager says otherwise.
const shareOf = (routeName: string): number => (shownShares.size === 0 ? 1 : shownShares.get(routeName) ?? 0);

// Whether two sets of shares say the same.
const sameShares = (first: ReadonlyMap<string, number>, second: ReadonlyMap<string, number>): boolean => {
    if (first.size !== second.size) return false;
    for (const [routeName, share] of first) {
        if (second.get(routeName) !== share) return false;
    }
    return true;
};

// The same shares as animated values, by route name, made on first use. A colour
// interpolated from one follows a swipe without drawing the screen's React tree again,
// which on every frame of a swipe made moving to and from the shopping list lag (#347).
const shareValues = new Map<string, Animated.Value>();

/**
 * Says how much of each tab page is on display; the tab bar calls it as the pager moves.
 * @param shares - The share of each page that shows any part, by route name
 */
export const setShownShares = (shares: ReadonlyMap<string, number>): void => {
    // Most frames of a swipe repeat the last shares (they move in steps): nothing to tell then.
    if (sameShares(shares, shownShares)) return;
    shownShares = shares;
    for (const [routeName, value] of shareValues) value.setValue(shareOf(routeName));
    for (const listener of shareListeners) listener();
};

/**
 * How much of one tab page is on display, as an animated value for styles that
 * follow a swipe frame by frame.
 * @param routeName - The tab's route, e.g. 'Cart'
 * @returns A value from 0 (not shown) to 1 (all of it), the same for every caller
 */
export const shownShareValue = (routeName: string): Animated.Value => {
    let value = shareValues.get(routeName);
    if (!value) {
        value = new Animated.Value(shareOf(routeName));
        shareValues.set(routeName, value);
    }
    return value;
};

/**
 * Follows how much of one tab page is on display.
 * @param routeName - The tab's route, e.g. 'Cart'
 * @returns From 0 (not shown) to 1 (all of it); 1 while no pager says otherwise
 */
export const useShownShare = (routeName: string): number => useSyncExternalStore(
    (listener) => {
        shareListeners.add(listener);
        return () => { shareListeners.delete(listener); };
    },
    () => shareOf(routeName),
);
