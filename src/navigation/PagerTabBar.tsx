import React, { useEffect, useLayoutEffect, useMemo } from 'react';
import type { ReactElement } from 'react';
import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import BottomBarSpace from '@shared/BottomBarSpace';
import { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import { useTheme } from '@theme/ThemeContext';
import { setPageTint, setShownShares, shownShareValue, useRouteTints } from '@shared/pageTint';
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
// The page over the tabs with a coloured top.
const COVERING_ROUTE = 'Shopping';

// The tab whose screen is on display, from the navigator's state.
const focusedTab = (routeName: string | undefined): TabId => {
    for (const [tabId, route] of Object.entries(TAB_ROUTES) as [TabId, string][]) {
        if (route === routeName) return tabId;
    }
    return 'home';
};

/**
 * The pager's side of the bottom bar: tells the bar above all pages (`BottomBar`) which screen is
 * on display and where the pager is, which moves the bar's highlight, tints the strip under
 * the status bar, and leaves room for the bar below the pages.
 * @param props - Component props, see {@link PagerTabBarProps}
 * @returns The room for the bar
 */
const PagerTabBar = ({ state, navigation, position, onOrderChange, tabsShown = true }: PagerTabBarProps): ReactElement => {
    const { colors } = useTheme();

    // The strip under the status bar takes the tint a page asks for (the green of the shopping list, which
    // covers the tabs), and the theme's background otherwise; always set, so
    // iOS reads every change at once (see pageTint). Mid-swipe it blends from one page's
    // tint to the next's as the finger moves, instead of switching halfway.
    const tints = useRouteTints();
    const { routes } = state;
    const background = colors.background;
    useEffect(() => {
        const tintOf = (index: number): string => {
            const route = routes[index]?.name;
            return (tabsShown ? route && tints.get(route) : tints.get(COVERING_ROUTE)) ?? background;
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

    // Mid-swipe the bar draws its highlight from the position; this one follows once the page has settled.
    const activeTab = focusedTab(state.routes[state.index]?.name);

    // Drawing the position in the bar is also what makes the web's Animated report it to the listener above.
    useLayoutEffect(() => {
        // Covered, the tabs stay what they were; a second set of them must not take the bar.
        if (!tabsShown) return;
        showPagerBar({ activeTab, position, openTab: tabId => navigation.navigate(TAB_ROUTES[tabId]), onOrderChange });
    }, [activeTab, position, navigation, onOrderChange, tabsShown]);

    // The pantry's button stands right above the bar and brings a fade of its own.
    const fadeOpacity = useMemo(() => shownShareValue(TAB_ROUTES.pantry).interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), []);
    return <BottomBarSpace fadeOpacity={fadeOpacity} />;
};

export default PagerTabBar;
