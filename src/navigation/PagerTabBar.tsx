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
import { setPageTint, useRouteTints } from '@shared/pageTint';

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
    const [shownIndex, setShownIndex] = useState(state.index);
    const [settledIndex, setSettledIndex] = useState(state.index);
    if (settledIndex !== state.index) {
        // A tab press or a finished swipe: follow the navigator.
        setSettledIndex(state.index);
        setShownIndex(state.index);
    }
    useEffect(() => {
        const listener = position.addListener(({ value }) => setShownIndex(Math.round(value)));
        return () => position.removeListener(listener);
    }, [position]);

    const shownRoute = state.routes[shownIndex]?.name ?? state.routes[state.index]?.name;
    const activeTab = focusedTab(shownRoute);

    // The strip under the status bar takes the tint of the page shown most (the cart's green),
    // already mid-swipe, and the theme's background otherwise, also while a screen covers the
    // tabs; always set, so iOS reads every change at once (see pageTint).
    const tints = useRouteTints();
    const routeTint = tabsShown && shownRoute ? tints.get(shownRoute) ?? null : null;
    const tint = routeTint ?? colors.background;
    useEffect(() => {
        setPageTint(tint);
    }, [tint]);
    useEffect(() => () => setPageTint(null), []);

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
