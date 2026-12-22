import React, { useEffect, useLayoutEffect, useState } from 'react';
import type { ReactElement } from 'react';
import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import BottomBarSpace from '@shared/BottomBarSpace';
import { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import { useTheme } from '@theme/ThemeContext';
import { setPageTint, setShownShares, useRouteTints } from '@shared/pageTint';
import { mixColors } from '@theme/colorMix';
import { showPagerBar } from './pagerBar';

/** Props of {@link PagerTabBar}: what the tab navigator passes, plus the order callback. */
export interface PagerTabBarProps extends MaterialTopTabBarProps {
    /** Called with the new order after the user dragged a tab to another place. */
    onOrderChange: (order: TabId[]) => void;
    /** Whether the tabs are on display, not covered by a screen pushed over them; defaults to true. */
    tabsShown?: boolean;
}

// The blend under the status bar changes in steps of 1/32 of a page: smooth to the eye,
// without replacing the tint for every pixel the finger moves.
const TINT_STEPS = 32;

// The tab whose screen is on display, from the navigator's state.
const focusedTab = (routeName: string | undefined): TabId => {
    for (const [tabId, route] of Object.entries(TAB_ROUTES) as [TabId, string][]) {
        if (route === routeName) return tabId;
    }
    return 'home';
};

/**
 * The pager's side of the bottom bar: tells the bar above all pages (`BottomBar`) which screen is
 * on display (already while a swipe passes halfway) and where the pager is, tints the strip under
 * the status bar, and leaves room for the bar below the pages.
 * @param props - Component props, see {@link PagerTabBarProps}
 * @returns The room for the bar
 */
const PagerTabBar = ({ state, navigation, position, onOrderChange, tabsShown = true }: PagerTabBarProps): ReactElement => {
    const { colors } = useTheme();

    // The page the pager shows most of, following the finger: the highlight moves
    // as soon as a swipe passes halfway, not only once the page has settled.
    // Each report says which settled page it was made on: one still queued while a screen covered
    // the tabs is applied after the jump to another tab, and must not take the highlight back (#415).
    const [shown, setShown] = useState({ page: state.index, settledOn: state.index });
    const [settledIndex, setSettledIndex] = useState(state.index);
    if (settledIndex !== state.index) {
        // A tab press or a finished swipe: follow the navigator.
        setSettledIndex(state.index);
        setShown({ page: state.index, settledOn: state.index });
    }
    const shownIndex = shown.settledOn === state.index ? shown.page : state.index;

    // The strip under the status bar takes the tint a page asks for (the cart's green), and
    // the theme's background otherwise, also while a screen covers the tabs; always set, so
    // iOS reads every change at once (see pageTint). Mid-swipe it blends from one page's
    // tint to the next's as the finger moves, instead of switching halfway.
    const tints = useRouteTints();
    const { routes } = state;
    const background = colors.background;
    useEffect(() => {
        const tintOf = (index: number): string => {
            const route = routes[index]?.name;
            return (tabsShown && route ? tints.get(route) ?? null : null) ?? background;
        };
        // How much of each page shows, for a screen that blends its own coloured top the same way.
        const shareShown = (left: number, share: number): void => {
            const shares = new Map<string, number>();
            const leftRoute = routes[left]?.name;
            const rightRoute = routes[left + 1]?.name;
            if (leftRoute) shares.set(leftRoute, 1 - share);
            if (rightRoute && share > 0) shares.set(rightRoute, share);
            setShownShares(shares);
        };
        setPageTint(tintOf(state.index));
        shareShown(state.index, 0);
        const listener = position.addListener(({ value }) => {
            const page = Math.round(value);
            // The same page again needs no render.
            setShown(last => (last.page === page && last.settledOn === state.index ? last : { page, settledOn: state.index }));
            const left = Math.floor(value);
            const share = Math.round((value - left) * TINT_STEPS) / TINT_STEPS;
            setPageTint(mixColors(tintOf(left), tintOf(left + 1), share));
            shareShown(left, share);
        });
        return () => position.removeListener(listener);
    }, [position, routes, state.index, tints, tabsShown, background]);
    useEffect(() => () => {
        setPageTint(null);
        setShownShares(new Map());
    }, []);

    const shownRoute = state.routes[shownIndex]?.name ?? state.routes[state.index]?.name;
    const activeTab = focusedTab(shownRoute);

    // Drawing the position in the bar is also what makes the web's Animated report it to the listener above.
    useLayoutEffect(() => {
        // Covered, the tabs stay what they were; a second set of them must not take the bar.
        if (!tabsShown) return;
        showPagerBar({ activeTab, position, openTab: tabId => navigation.navigate(TAB_ROUTES[tabId]), onOrderChange });
    }, [activeTab, position, navigation, onOrderChange, tabsShown]);

    return <BottomBarSpace />;
};

export default PagerTabBar;
