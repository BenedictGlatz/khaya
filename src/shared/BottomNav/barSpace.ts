import { NAV_BAR_HEIGHT } from '@theme/surfaces';

/** Space between the page's content and the bar, in points. */
export const BAR_TOP_GAP = 8;
// The bar floats this far above the screen's edge, or above the home indicator's area where there is one.
const GAP_ABOVE_EDGE = 14;
const GAP_ABOVE_INDICATOR = 22;

/**
 * The space below the bottom bar.
 * @param bottomInset - The safe area at the bottom, 0 without a home indicator
 * @returns The space in points
 */
export const spaceBelowBar = (bottomInset: number): number =>
    bottomInset > 0 ? bottomInset + GAP_ABOVE_INDICATOR : GAP_ABOVE_EDGE;

/**
 * What a page leaves free at its bottom for the bar, which floats above all pages.
 * @param bottomInset - The safe area at the bottom
 * @returns The height in points
 */
export const heightOfBarArea = (bottomInset: number): number => BAR_TOP_GAP + NAV_BAR_HEIGHT + spaceBelowBar(bottomInset);
