import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import BottomNav, { TAB_ROUTES } from '@shared/BottomNav';
import type { TabId } from '@shared/BottomNav';
import { useTheme } from '@theme/ThemeContext';

/** Props of {@link PagerTabBar}: what the tab navigator passes, plus the order callback. */
export interface PagerTabBarProps extends MaterialTopTabBarProps {
    /** Called with the new order after the user dragged a tab to another place. */
    onOrderChange: (order: TabId[]) => void;
}

// The indicator leaves this share of a tab's width free on each side.
const INDICATOR_INSET = 0.3;

// The tab whose screen is on display, from the navigator's state.
const focusedTab = (routeName: string | undefined): TabId => {
    for (const [tabId, route] of Object.entries(TAB_ROUTES) as [TabId, string][]) {
        if (route === routeName) return tabId;
    }
    return 'home';
};

/**
 * The bottom bar under the tab pager: highlights the screen on display (already
 * while a swipe passes halfway), opens a tab when it is pressed, and keeps clear
 * of the home indicator.
 * @param props - Component props, see {@link PagerTabBarProps}
 * @returns The bar
 */
const PagerTabBar = ({ state, navigation, position, onOrderChange }: PagerTabBarProps): ReactElement => {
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

    const activeTab = focusedTab(state.routes[shownIndex]?.name ?? state.routes[state.index]?.name);

    // A short line above the active tab that slides with the finger. Drawing the
    // position is also what makes the web's Animated report it to the listener above.
    const [barWidth, setBarWidth] = useState(0);
    const tabWidth = barWidth / Math.max(1, state.routes.length);
    const lastIndex = Math.max(1, state.routes.length - 1);
    const indicatorX = position.interpolate({
        inputRange: [0, lastIndex],
        outputRange: [tabWidth * INDICATOR_INSET, tabWidth * (lastIndex + INDICATOR_INSET)],
        extrapolate: 'clamp',
    });

    return (
        <SafeAreaView edges={['bottom', 'left', 'right']} style={{ backgroundColor: colors.background }}>
            <View onLayout={event => setBarWidth(event.nativeEvent.layout.width)}>
                <BottomNav
                    activeTab={activeTab}
                    onTabPress={tabId => navigation.navigate(TAB_ROUTES[tabId])}
                    onOrderChange={onOrderChange}
                />
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.indicator,
                        {
                            width: tabWidth * (1 - 2 * INDICATOR_INSET),
                            backgroundColor: colors.primary,
                            transform: [{ translateX: indicatorX }],
                        },
                    ]}
                />
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    indicator: {
        position: 'absolute',
        top: 0,
        left: 0,
        height: 2,
        borderRadius: 1,
    },
});

export default PagerTabBar;
