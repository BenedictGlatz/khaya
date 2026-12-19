import React, { useState, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, PanResponder, Dimensions } from 'react-native';
import { useTranslations } from '@i18n/useTranslations';
import type { TabRouteName } from '@navigation/types';
import { useTheme } from '@theme/ThemeContext';
import { saveTabOrder, loadTabOrder } from '@core/storage';
import strings from './BottomNav.i18n';
import { PlannerIcon, CartIcon, HomeIcon, DishesIcon, IngredientsIcon } from './BottomNavIcons';
import type { TabIconProps } from './BottomNavIcons';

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
    /** The highlighted tab; defaults to `'home'`. */
    activeTab?: TabId;
    /** Called with the pressed tab; the screen navigates, usually to `TAB_ROUTES[tabId]`. */
    onTabPress?: (tabId: TabId) => void;
    /** Called with the new order after a tab was dragged to another place. */
    onOrderChange?: (order: TabId[]) => void;
}

/**
 * Bottom navigation bar with draggable tab reordering: long-press a tab, then
 * drag it sideways. The order is saved and restored on the next start.
 * @param props - Component props, see {@link BottomNavProps}
 * @returns Rendered bottom navigation bar
 */
const BottomNav = ({ activeTab = 'home', onTabPress, onOrderChange }: BottomNavProps): ReactElement => {
    const { colors } = useTheme();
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
            onTabPress(tabId);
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

    return (
        <View
            style={[styles.container, { backgroundColor: colors.surface }]}
            {...panResponder.panHandlers}
        >
            {tabs.map((tab, index) => {
                const isActive = activeTab === tab.id;
                const IconComponent = tab.Icon;
                const isDragging = draggedIndex === index;

                return (
                    <TouchableOpacity
                        key={tab.id}
                        testID={`tab-${tab.id}`}
                        style={[
                            styles.tab,
                            isDragging && styles.draggingTab,
                        ]}
                        onPress={() => handleTabPress(tab.id)}
                        onPressIn={() => handleLongPressStart(index)}
                        onPressOut={handlePressOut}
                        activeOpacity={0.7}
                    >
                        <IconComponent
                            active={isActive}
                            color={isActive ? colors.primaryText : colors.textSecondary}
                        />
                        <Text style={[
                            styles.label,
                            { color: isActive ? colors.primaryText : colors.textSecondary },
                            isActive && styles.labelActive,
                        ]}>
                            {t(tab.id)}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        paddingVertical: 8,
        paddingHorizontal: 4,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.05)',
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
    },
    draggingTab: {
        opacity: 0.8,
        transform: [{ scale: 1.15 }],
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 8,
    },
    label: {
        fontSize: 12,
        marginTop: 4,
    },
    labelActive: {
        fontWeight: '600',
    },
});

export default BottomNav;
