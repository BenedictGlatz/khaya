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
