import { useSyncExternalStore } from 'react';
import type { Animated } from 'react-native';
import type { TabId } from '@shared/BottomNav';

/**
 * What the tab pager tells the bottom bar. The bar floats above all pages (ADR 0043), outside the
 * pager's own tree, so the pager hands it over here instead of drawing it.
 */
export interface PagerBar {
    /** The tab on display, or the one a covering page was opened from. */
    activeTab: TabId;
    /** The pager's position, for the accent circle to slide with the finger. */
    position: Animated.AnimatedInterpolation<number>;
    /** Opens a tab of the pager. */
    openTab: (tabId: TabId) => void;
    /** Takes a new order of the tabs. */
    onOrderChange: (order: TabId[]) => void;
}

let current: PagerBar | null = null;
const listeners = new Set<() => void>();

/**
 * Hands the bar what it draws.
 * @param bar - The pager's side of the bar
 */
export const showPagerBar = (bar: PagerBar): void => {
    current = bar;
    listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/**
 * What the pager handed over last.
 * @returns The pager's side of the bar, or null before the tabs were shown
 */
export const usePagerBar = (): PagerBar | null => useSyncExternalStore(subscribe, () => current, () => current);
