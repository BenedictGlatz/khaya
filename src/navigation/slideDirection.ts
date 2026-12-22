import { Animated } from 'react-native';
import type { TabId } from '@shared/BottomNav';

// How the web app's root stack slides (rootStack.web.ts), as shares of the window's width.
// Where a screen leaves to: 1 is the right, where it also came in from.
const DEFAULT_EXIT_SIDE = 1;
// Where the screen below waits: a little to the left, so it follows more slowly.
const DEFAULT_COVERED_SHIFT = -0.3;

/** The side a closing screen leaves to: 1 for the right, -1 for the left. */
export const exitSide = new Animated.Value(DEFAULT_EXIT_SIDE);

/** Where the screen below a covering one waits, as a share of the width; it comes in from there. */
export const coveredShift = new Animated.Value(DEFAULT_COVERED_SHIFT);

/**
 * Which way a tab lies from another one in the bottom bar.
 * @param order - The tabs as the bar shows them, from the left
 * @param from - The tab to look from
 * @param to - The tab to look for
 * @returns 1 for the right, -1 for the left, 0 for the same tab
 */
export const sideOfTab = (order: readonly TabId[], from: TabId, to: TabId): number =>
    Math.sign(order.indexOf(to) - order.indexOf(from));

/**
 * Sets how the next closing screen slides away: to a tab on the right the page moves to the left and
 * the tab comes in from the right, as when swiping between the tabs, and the other way round. Back to
 * the same tab the screen leaves to the right, where it came from.
 * @param side - Where the opened tab lies, see {@link sideOfTab}
 */
export const slideTowards = (side: number): void => {
    exitSide.setValue(side === 0 ? DEFAULT_EXIT_SIDE : -side);
    coveredShift.setValue(side === 0 ? DEFAULT_COVERED_SHIFT : side);
};

/** Back to the usual way, once a screen has slid away. */
export function resetSlide(): void {
    slideTowards(0);
}
