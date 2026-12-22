/* eslint-disable react-native/no-unused-styles -- Styles come from the createStyles(colors) theme factory, which this rule cannot follow, so every style would be reported as unused. See ADR 0009. */
import React, { useContext, useState, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, View, Text, StyleSheet, TouchableOpacity, PanResponder, Dimensions } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { useTranslations } from '@i18n/useTranslations';
import type { TabRouteName } from '@navigation/types';
import { useTheme } from '@theme/ThemeContext';
import type { ThemeColors } from '@theme/colors';
import { TEXT } from '@theme/typography';
import { NAV_ACTIVE_CIRCLE, NAV_BAR_SIDE_GAP, navBarSurface } from '@theme/surfaces';
import { saveTabOrder, loadTabOrder } from '@core/storage';
import strings from './BottomNav.i18n';
import { PlannerIcon, CartIcon, HomeIcon, DishesIcon, IngredientsIcon } from './BottomNavIcons';
import type { TabIconProps } from './BottomNavIcons';

import { BAR_TOP_GAP, spaceBelowBar } from './barSpace';
import { orderTabIds } from './tabOrder';
import type { TabId } from './tabOrder';

export type { TabId };

/** The screen each tab opens. */
export const TAB_ROUTES: Readonly<Record<TabId, TabRouteName>> = {
    planner: 'Diet',
    cart: 'Cart',
    home: 'Dashboard',
    dishes: 'Dishes',
    ingredients: 'Ingredients',
};

interface Tab {
    id: TabId;
    Icon: (props: TabIconProps) => ReactElement;
}

// How long a press must last before the tab can be dragged, and how long an
// untouched drag stays active before it cancels itself.
const LONG_PRESS_MS = 500;
const DRAG_IDLE_CANCEL_MS = 3000;
// Space inside the pill at its two ends.
const BAR_INNER_PADDING = 4;
// Each tab's touch area, nearly the bar's height.
const TAB_HEIGHT = 60;
// The current tab's icon, on the accent circle, is drawn a little larger and bolder.
const ACTIVE_ICON_SIZE = 26;
const ACTIVE_ICON_STROKE = 2.3;
// The icon turns from the usual to the active look while the circle is between 0.65 and 0.35 tabs away.
const LOOK_CHANGE_FAR = 0.65;
const LOOK_CHANGE_NEAR = 0.35;

// Default tab order; the tab id is also its label key in BottomNav.i18n.ts.
const DEFAULT_TABS: Tab[] = [
    { id: 'planner', Icon: PlannerIcon },
    { id: 'cart', Icon: CartIcon },
    { id: 'home', Icon: HomeIcon },
    { id: 'dishes', Icon: DishesIcon },
    { id: 'ingredients', Icon: IngredientsIcon },
];

/** Props of {@link BottomNav}. */
export interface BottomNavProps {
    /** The tab whose screen is on display, for screen readers; defaults to `'home'`. Without `indicatorPosition` it is also drawn as such. */
    activeTab?: TabId;
    /** Called with the pressed tab and the bar's order; the screen navigates, usually to `TAB_ROUTES[tabId]`. */
    onTabPress?: (tabId: TabId, order: readonly TabId[]) => void;
    /** Called with the new order after a tab was dragged to another place. */
    onOrderChange?: (order: TabId[]) => void;
    /**
     * Where the accent circle is, as a tab index that may lie between two tabs:
     * the pager's position, so the circle slides with the finger. The active icon is drawn from it
     * too, so the two can never disagree (#440). Left out, both stay with the active tab.
     */
    indicatorPosition?: Animated.AnimatedInterpolation<number> | Animated.Value;
}

/**
 * Bottom navigation bar with draggable tab reordering: long-press a tab, then
 * drag it sideways. The order is saved and restored on the next start.
 * It keeps clear of the home indicator by itself; `BottomBar` draws it once, above all pages.
 * @param props - Component props, see {@link BottomNavProps}
 * @returns Rendered bottom navigation bar
 */
const BottomNav = ({ activeTab = 'home', onTabPress, onOrderChange, indicatorPosition }: BottomNavProps): ReactElement => {
    const { colors, isDarkMode } = useTheme();
    const styles = createStyles(colors, isDarkMode);
    const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
    const bottomSpace = spaceBelowBar(bottomInset);
    const [barWidth, setBarWidth] = useState(0);
    const { t } = useTranslations(strings);
    const [tabs, setTabs] = useState<Tab[]>(DEFAULT_TABS);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const dragCancelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const screenWidth = Dimensions.get('window').width;
    const tabWidth = screenWidth / DEFAULT_TABS.length;

    // Refs that mirror state so PanResponder callbacks always see current values
    const draggedIndexRef = useRef<number | null>(null);
    const tabsRef = useRef<Tab[]>(DEFAULT_TABS);
    // The PanResponder below is made once, so it reads the latest callback through a ref.
    const onOrderChangeRef = useRef(onOrderChange);
    onOrderChangeRef.current = onOrderChange;

    useEffect(() => {
        draggedIndexRef.current = draggedIndex;
    }, [draggedIndex]);

    useEffect(() => {
        tabsRef.current = tabs;
    }, [tabs]);

    // Load custom tab order on mount
    useEffect(() => {
        const loadCustomOrder = async () => {
            const savedOrder = await loadTabOrder();
            if (savedOrder && Array.isArray(savedOrder)) {
                // The same order rule the tab swipe uses (tabOrder.ts).
                const reorderedTabs: Tab[] = [];
                for (const id of orderTabIds(savedOrder)) {
                    const tab = DEFAULT_TABS.find(candidate => candidate.id === id);
                    if (tab) reorderedTabs.push(tab);
                }
                setTabs(reorderedTabs);
            }
        };
        loadCustomOrder();
    }, []);

    const cancelDrag = () => {
        draggedIndexRef.current = null;
        setDraggedIndex(null);
        if (dragCancelTimer.current) {
            clearTimeout(dragCancelTimer.current);
            dragCancelTimer.current = null;
        }
    };

    const handleLongPressStart = (index: number) => {
        longPressTimer.current = setTimeout(() => {
            draggedIndexRef.current = index;
            setDraggedIndex(index);
            // Auto-cancel drag after 3s of inactivity
            dragCancelTimer.current = setTimeout(cancelDrag, DRAG_IDLE_CANCEL_MS);
        }, LONG_PRESS_MS);
    };

    const handlePressOut = () => {
        if (longPressTimer.current) {
            clearTimeout(longPressTimer.current);
        }
    };

    const handleTabPress = (tabId: TabId) => {
        // If in drag mode, cancel it instead of navigating
        if (draggedIndexRef.current !== null) {
            cancelDrag();
            return;
        }
        if (onTabPress) {
            onTabPress(tabId, tabs.map(tab => tab.id));
        }
    };

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: () => draggedIndexRef.current !== null,
            onPanResponderMove: (_, gestureState) => {
                const currentDragIndex = draggedIndexRef.current;
                if (currentDragIndex === null) return;

                // Reset auto-cancel timer on movement
                if (dragCancelTimer.current) {
                    clearTimeout(dragCancelTimer.current);
                    dragCancelTimer.current = setTimeout(cancelDrag, DRAG_IDLE_CANCEL_MS);
                }

                const currentTabs = tabsRef.current;
                const targetIndex = Math.max(0, Math.min(
                    currentTabs.length - 1,
                    Math.floor(gestureState.moveX / tabWidth),
                ));

                if (targetIndex !== currentDragIndex) {
                    const newTabs = [...currentTabs];
                    const [draggedTab] = newTabs.splice(currentDragIndex, 1);
                    if (!draggedTab) return;
                    newTabs.splice(targetIndex, 0, draggedTab);
                    tabsRef.current = newTabs;
                    draggedIndexRef.current = targetIndex;
                    setTabs(newTabs);
                    setDraggedIndex(targetIndex);
                }
            },
            onPanResponderRelease: () => {
                if (draggedIndexRef.current !== null) {
                    const tabOrder = tabsRef.current.map(tab => tab.id);
                    saveTabOrder(tabOrder);
                    onOrderChangeRef.current?.(tabOrder);
                    cancelDrag();
                }
            },
        }),
    ).current;

    // The accent circle sits centred under a tab: tab i's centre, minus half the circle.
    const tabSlot = (barWidth - 2 * BAR_INNER_PADDING) / tabs.length;
    const circleLeftOf = (index: number): number => BAR_INNER_PADDING + tabSlot * (index + 0.5) - NAV_ACTIVE_CIRCLE / 2;
    const lastIndex = Math.max(1, tabs.length - 1);
    const activeIndex = Math.max(0, tabs.findIndex(tab => tab.id === activeTab));
    const circleX = indicatorPosition
        ? indicatorPosition.interpolate({ inputRange: [0, lastIndex], outputRange: [circleLeftOf(0), circleLeftOf(lastIndex)], extrapolate: 'clamp' })
        : circleLeftOf(activeIndex);
    // How much of a tab's look is the active one (away 0, under 1) or the usual one (away 1, under 0), by how near the circle is.
    const lookShare = (index: number, away: number, under: number): Animated.AnimatedInterpolation<number> | number => {
        if (!indicatorPosition) return index === activeIndex ? under : away;
        return indicatorPosition.interpolate({
            inputRange: [index - LOOK_CHANGE_FAR, index - LOOK_CHANGE_NEAR, index + LOOK_CHANGE_NEAR, index + LOOK_CHANGE_FAR],
            outputRange: [away, under, under, away],
            extrapolate: 'clamp',
        });
    };

    return (
        <View pointerEvents="box-none" style={[styles.outer, { paddingBottom: bottomSpace }]}>
            {/* Content scrolled down fades out above the bar instead of ending at a hard edge, as at the top. */}
            <View
                style={styles.bar}
                onLayout={event => setBarWidth(event.nativeEvent.layout.width)}
                {...panResponder.panHandlers}
            >
                {barWidth > 0 ? (
                    <Animated.View pointerEvents="none" style={[styles.activeCircle, { transform: [{ translateX: circleX }] }]} />
                ) : null}
                {tabs.map((tab, index) => {
                    const isActive = activeTab === tab.id;
                    const IconComponent = tab.Icon;
                    const isDragging = draggedIndex === index;

                    // Every tab has both looks, one over the other: icon and name, and on the accent circle the icon only.
                    return (
                        <TouchableOpacity
                            key={tab.id}
                            testID={`tab-${tab.id}`}
                            style={[styles.tab, isDragging && styles.draggingTab]}
                            onPress={() => handleTabPress(tab.id)}
                            onPressIn={() => handleLongPressStart(index)}
                            onPressOut={handlePressOut}
                            activeOpacity={0.7}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: isActive }}
                            accessibilityLabel={t(tab.id)}
                        >
                            <Animated.View style={[styles.look, { opacity: lookShare(index, 1, 0) }]}>
                                <IconComponent color={colors.textSecondary} />
                                <Text style={styles.label} numberOfLines={1}>{t(tab.id)}</Text>
                            </Animated.View>
                            <Animated.View
                                pointerEvents="none"
                                style={[styles.look, styles.activeLook, { opacity: lookShare(index, 0, 1) }]}
                                testID={`tab-${tab.id}-active-look`}
                            >
                                <IconComponent color={colors.onPrimary} size={ACTIVE_ICON_SIZE} strokeWidth={ACTIVE_ICON_STROKE} />
                            </Animated.View>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
};

const createStyles = (colors: ThemeColors, isDarkMode: boolean) => StyleSheet.create({
    outer: {
        paddingTop: BAR_TOP_GAP,
        paddingHorizontal: NAV_BAR_SIDE_GAP,
    },
    bar: {
        ...navBarSurface(colors, isDarkMode),
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: BAR_INNER_PADDING,
    },
    activeCircle: {
        position: 'absolute',
        left: 0,
        width: NAV_ACTIVE_CIRCLE,
        height: NAV_ACTIVE_CIRCLE,
        borderRadius: NAV_ACTIVE_CIRCLE / 2,
        backgroundColor: colors.primary,
    },
    tab: {
        flex: 1,
        height: TAB_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
    },
    look: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
    },
    activeLook: {
        ...StyleSheet.absoluteFillObject,
    },
    draggingTab: {
        opacity: 0.8,
        transform: [{ scale: 1.15 }],
    },
    label: {
        ...TEXT.nav,
        color: colors.textSecondary,
    },
});

export default BottomNav;
