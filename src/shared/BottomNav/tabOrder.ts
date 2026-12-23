/**
 * The order of the bottom bar's tabs. Free of React, so the bar and the tab
 * pager (`TabsNavigator`) share one rule.
 */
/** The tabs of the bottom navigation. */
export type TabId = 'training' | 'planner' | 'home' | 'dishes' | 'pantry';

/** The order the bar starts with, before the user rearranges it. */
export const DEFAULT_TAB_ORDER: readonly TabId[] = ['training', 'planner', 'home', 'dishes', 'pantry'];

// Until #448 the ingredients had a tab of their own; the pantry takes its place in a saved order.
const RENAMED_TABS: Readonly<Record<string, TabId>> = { ingredients: 'pantry' };

/**
 * The tab order to show: the saved one, with unknown ids dropped and tabs it
 * does not know yet (added in an update) put in front of the tab that follows them by default.
 * @param saved - The order as stored, or null when the user never rearranged it
 * @returns Every tab exactly once
 */
export const orderTabIds = (saved: readonly string[] | null): TabId[] => {
    const order: TabId[] = [];
    for (const id of saved ?? []) {
        const tab = RENAMED_TABS[id] ?? DEFAULT_TAB_ORDER.find(candidate => candidate === id);
        if (tab && !order.includes(tab)) order.push(tab);
    }
    // From the back, so that the tab following a missing one is already in the order.
    for (const [index, tab] of [...DEFAULT_TAB_ORDER.entries()].reverse()) {
        if (order.includes(tab)) continue;
        const follower = DEFAULT_TAB_ORDER[index + 1];
        order.splice(follower ? order.indexOf(follower) : order.length, 0, tab);
    }
    return order;
};
