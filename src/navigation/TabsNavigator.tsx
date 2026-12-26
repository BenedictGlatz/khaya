import React, { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useIsFocused } from '@react-navigation/native';
import DashboardScreen from '@features/dashboard/DashboardScreen';
import DietScreen from '@features/diet/DietScreen';
import DishesScreen from '@features/dishes/DishesScreen';
import PantryScreen from '@features/pantry/PantryScreen';
import TrainingScreen from '@features/training/TrainingScreen';
import { SCREEN_SLIDE_MS } from '@core/constants';
import type { TabId } from '@shared/BottomNav';
import { orderTabIds } from '@shared/BottomNav/tabOrder';
import { loadTabOrder } from '@core/storage';
import { useTheme } from '@theme/ThemeContext';
import PagerTabBar from './PagerTabBar';
import useNoClippedScroll from './useNoClippedScroll';
import type { TabParamList } from './types';

const Tab = createMaterialTopTabNavigator<TabParamList>();

// One screen of the pager. A switch rather than a lookup table, so each
// screen's name and component stay checked against each other.
const renderTabScreen = (tabId: TabId): ReactElement => {
    switch (tabId) {
        case 'training':
            return <Tab.Screen key={tabId} name="Training" component={TrainingScreen} />;
        case 'planner':
            return <Tab.Screen key={tabId} name="Diet" component={DietScreen} />;
        case 'home':
            return <Tab.Screen key={tabId} name="Dashboard" component={DashboardScreen} />;
        case 'dishes':
            return <Tab.Screen key={tabId} name="Dishes" component={DishesScreen} />;
        case 'pantry':
            return <Tab.Screen key={tabId} name="Pantry" component={PantryScreen} />;
    }
};

/**
 * The tab screens side by side in a pager, in the bottom bar's order.
 * Swiping drags the screen with the finger and shows its neighbour moving in,
 * like turning a page; every screen is rendered ahead so it is there
 * mid-swipe. The first and last tab do not wrap around. Pressing a tab jumps
 * straight to it.
 * @returns The tab navigator
 */
const TabsNavigator = (): ReactElement => {
    // Covered by Settings or another screen pushed over the tabs, the shopping list's tint must not stay.
    const tabsShown = useIsFocused();
    // A tab opened from a covering screen must stand in its place while that screen slides away, so the
    // pager turns its pages without a motion of its own until the slide is over.
    const [slideOver, setSlideOver] = useState(true);
    if (!tabsShown && slideOver) setSlideOver(false);
    useEffect(() => {
        if (!tabsShown) return undefined;
        const timer = setTimeout(() => setSlideOver(true), SCREEN_SLIDE_MS);
        return () => clearTimeout(timer);
    }, [tabsShown]);
    const { colors } = useTheme();
    const [order, setOrder] = useState<TabId[] | null>(null);
    // Web: the browser must not shift the pager sideways when something gets the focus.
    useNoClippedScroll();

    // The pages must follow the bar's saved order, so wait for it.
    useEffect(() => {
        let mounted = true;
        loadTabOrder()
            .then(saved => { if (mounted) setOrder(orderTabIds(saved)); })
            .catch(() => { if (mounted) setOrder(orderTabIds(null)); });
        return () => { mounted = false; };
    }, []);

    if (!order) {
        return <View style={{ flex: 1, backgroundColor: colors.background }} />;
    }

    return (
        <Tab.Navigator
            initialRouteName="Dashboard"
            tabBarPosition="bottom"
            tabBar={props => <PagerTabBar {...props} onOrderChange={setOrder} tabsShown={tabsShown} />}
            screenOptions={{
                // All screens are mounted at the start. Mounting one lazily
                // (with its storage load) while a swipe is still moving took a
                // frame or two and made the swipe stutter now and then.
                lazy: false,
                animationEnabled: slideOver,
                // Nothing is cut at its edge: the shadow of the pantry's button falls into the bar's room.
                sceneStyle: { backgroundColor: colors.background, overflow: 'visible' },
            }}
        >
            {order.map(renderTabScreen)}
        </Tab.Navigator>
    );
};

export default TabsNavigator;
