import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { TOP_FADE_HEIGHT } from '@core/constants';
import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import { useTheme } from '@theme/ThemeContext';
import { setPageTint, setShownShares, useRouteTints } from '@shared/pageTint';
import { mixColors } from '@theme/colorMix';

/** Props of {@link PagerTabBar}: what the tab navigator passes, plus the order callback. */
export interface PagerTabBarProps extends MaterialTopTabBarProps {
    /** Called with the new order after the user dragged a tab to another place. */
    onOrderChange: (order: TabId[]) => void;
    /** Whether the tabs are on display, not covered by a screen pushed over them; defaults to true. */
    tabsShown?: boolean;
}

// The pill floats this far above the screen's bottom edge, or above the home
// indicator less this much where there is one (22 pt on an iPhone, as designed).
const MIN_BOTTOM_GAP = 14;
const HOME_INDICATOR_OVERLAP = 12;
const BOTTOM_FADE_ID = 'bottom-fade-gradient';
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
 * The floating tab bar under the tab pager: highlights the screen on display
 * (already while a swipe passes halfway) with an accent circle that slides with
 * the finger, opens a tab when it is pressed, and keeps clear of the home indicator.
 * @param props - Component props, see {@link PagerTabBarProps}
 * @returns The bar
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

    // The accent circle slides with the finger. Drawing the position is also what
    // makes the web's Animated report it to the listener above.
    const insets = useSafeAreaInsets();
    const bottomSpace = Math.max(MIN_BOTTOM_GAP, insets.bottom - HOME_INDICATOR_OVERLAP);

    return (
        <SafeAreaView edges={['left', 'right']} style={{ backgroundColor: colors.background }}>
            {/* Content scrolled down fades out above the bar instead of ending at a hard edge, as at the top. */}
            <View pointerEvents="none" style={styles.bottomFade}>
                <Svg width="100%" height={TOP_FADE_HEIGHT}>
                    <Defs>
                        <LinearGradient id={BOTTOM_FADE_ID} x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
                            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
                        </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="100%" height={TOP_FADE_HEIGHT} fill={`url(#${BOTTOM_FADE_ID})`} />
                </Svg>
            </View>
            <BottomNav
                activeTab={activeTab}
                onTabPress={tabId => navigation.navigate(TAB_ROUTES[tabId])}
                onOrderChange={onOrderChange}
                indicatorPosition={position}
                bottomSpace={bottomSpace}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    bottomFade: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: -TOP_FADE_HEIGHT,
        height: TOP_FADE_HEIGHT,
    },
});

export default PagerTabBar;
