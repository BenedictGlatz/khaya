// What counts as a tap on the tree. On Start the scene lies in a page that scrolls and between tabs that are swiped; a
// browser also reports a click where a mouse lets go after dragging, and that must not water.

/** A point on the screen. */
export interface ScreenPoint {
    x: number;
    y: number;
}

// A finger rolls a little while it taps.
const STEADY_WITHIN = 12;

/**
 * Whether a press that ended where the finger still was is a tap.
 * @param down - Where it went down; null for a key or a screen reader, which have no place
 * @param up - Where it was let go
 * @returns False when it moved, as in a swipe or while scrolling
 */
export const isSteady = (down: ScreenPoint | null, up: ScreenPoint): boolean => down === null || Math.hypot(up.x - down.x, up.y - down.y) <= STEADY_WITHIN;

/**
 * Calls back for real taps on a button only, also for those with the keyboard or a screen reader.
 * @param button - The button
 * @param onTap - What a tap does
 */
export const listenForTaps = (button: HTMLButtonElement, onTap: () => void): void => {
    let down: ScreenPoint | null = null;
    button.addEventListener('pointerdown', ({ clientX, clientY }) => { down = { x: clientX, y: clientY }; });
    button.addEventListener('click', ({ clientX, clientY, detail }) => {
        // A click without a count comes from a key or a screen reader.
        const isTap = detail === 0 || isSteady(down, { x: clientX, y: clientY });
        down = null;
        if (isTap) onTap();
    });
};
