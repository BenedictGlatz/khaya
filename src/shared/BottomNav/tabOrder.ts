/**
 * The order of the bottom bar's tabs, and which tab a sideways swipe leads to.
 * Free of React, so the bar and the swipe area share one rule.
 */
import {
    TAB_SWIPE_MIN_DISTANCE,
    TAB_SWIPE_MIN_VELOCITY,
} from '@core/constants';

/** The tabs of the bottom navigation. */
export type TabId = 'planner' | 'cart' | 'home' | 'dishes' | 'ingredients';

/** The order the bar starts with, before the user rearranges it. */
export const DEFAULT_TAB_ORDER: readonly TabId[] = ['planner', 'cart', 'home', 'dishes', 'ingredients'];

/** Which way a swipe goes through the bar: to the tab on the left or on the right. */
export type SwipeStep = 'previous' | 'next';

/**
 * The tab order to show: the saved one, with unknown ids dropped and tabs it
 * does not know yet (added in an update) appended in their default place.
 * @param saved - The order as stored, or null when the user never rearranged it
 * @returns Every tab exactly once
 */
export const orderTabIds = (saved: readonly string[] | null): TabId[] => {
    const order: TabId[] = [];
    for (const id of saved ?? []) {
        const tab = DEFAULT_TAB_ORDER.find(candidate => candidate === id);
        if (tab && !order.includes(tab)) order.push(tab);
    }
    for (const tab of DEFAULT_TAB_ORDER) {
        if (!order.includes(tab)) order.push(tab);
    }
    return order;
};

/**
 * The tab next to the current one in the bar. The ends do not wrap around:
 * swiping past the first or the last tab does nothing.
 * @param order - The bar's order, left to right
 * @param current - The tab on screen
 * @param step - 'previous' for the tab on the left, 'next' for the one on the right
 * @returns The neighbouring tab, or null at the end of the bar
 */
export const neighbourTab = (order: readonly TabId[], current: TabId, step: SwipeStep): TabId | null => {
    const index = order.indexOf(current);
    if (index === -1) return null;
    const target = step === 'next' ? index + 1 : index - 1;
    return order[target] ?? null;
};

/**
 * Whether a finished sideways drag was a swipe, and which way. Like turning a
 * page: moving the finger to the left brings the tab on the right.
 * @param translationX - How far the finger moved, in points; negative is to the left
 * @param velocityX - Its speed when lifted, in points per second
 * @returns The step through the bar, or null when the drag was too short and too slow
 */
export const swipeStep = (translationX: number, velocityX: number): SwipeStep | null => {
    const farEnough = Math.abs(translationX) >= TAB_SWIPE_MIN_DISTANCE;
    // A quick flick counts too, but only in the direction the finger actually moved.
    const fastEnough = Math.abs(velocityX) >= TAB_SWIPE_MIN_VELOCITY && Math.sign(velocityX) === Math.sign(translationX);
    if (!farEnough && !fastEnough) return null;
    return translationX < 0 ? 'next' : 'previous';
};
