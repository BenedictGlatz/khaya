import { useSyncExternalStore } from 'react';

/**
 * The colour iOS tints the strip under the status bar with, in the web app.
 *
 * Since iOS 26 the status bar of a web app sits on a soft edge effect that
 * iOS colours from the page's own background and `theme-color`, not from what
 * the app draws there. The page background is the app's dark default, so a
 * screen whose top is coloured (the shopping list's green header) got a dark
 * band fading into it. Such a screen sets the tint to its colour while shown.
 * Off the web there is no page, and this does nothing.
 */

const THEME_COLOR_META = 'theme-color';

/**
 * Tints the page under the status bar, or gives it back its own colour.
 * @param color - The colour to show there, or null for the page's default
 */
export const setPageTint = (color: string | null): void => {
    if (typeof document === 'undefined') return;
    const targets = [document.documentElement, document.body];
    for (const element of targets) {
        if (element) element.style.backgroundColor = color ?? '';
    }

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
