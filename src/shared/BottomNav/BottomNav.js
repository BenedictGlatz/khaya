import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, PanResponder, Dimensions } from 'react-native';
import Svg, { Path, Circle, Line, Rect } from 'react-native-svg';
import { useTranslations } from '@i18n/useTranslations';
import { useTheme } from '@theme/ThemeContext';
import { saveTabOrder, loadTabOrder } from '@core/storage';
import strings from './BottomNav.i18n';

// Planner Icon (Calendar grid)
const PlannerIcon = ({ active, color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth="2" fill="none" />
        <Line x1="3" y1="9" x2="21" y2="9" stroke={color} strokeWidth="2" />
        <Line x1="3" y1="15" x2="21" y2="15" stroke={color} strokeWidth="2" />
        <Line x1="9" y1="3" x2="9" y2="21" stroke={color} strokeWidth="2" />
        <Line x1="15" y1="3" x2="15" y2="21" stroke={color} strokeWidth="2" />
    </Svg>
);

// Cart Icon (Shopping cart)
const CartIcon = ({ active, color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M1 1H5L5.4 3M5.4 3H23L19 13H7M5.4 3L7 13M7 13L5 17H19"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Circle cx="8" cy="21" r="2" stroke={color} strokeWidth="2" fill={active ? color : 'none'} />
        <Circle cx="18" cy="21" r="2" stroke={color} strokeWidth="2" fill={active ? color : 'none'} />
    </Svg>
);

// Home Icon
const HomeIcon = ({ active, color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
        />
        <Path
            d="M9 22V12H15V22"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// Dishes Icon (Circle with X)
const DishesIcon = ({ active, color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" fill="none" />
        <Path d="M9 9L15 15" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <Path d="M15 9L9 15" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
);

// Ingredients Icon (Banana)
const IngredientsIcon = ({ active, color }) => (
    <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <Path
            d="M4 14C4 14 5 7 10 5C15 3 20 4 21 6C22 8 20 10 18 11C16 12 10 14 8 18C6 22 4 14 4 14Z"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
        />
        <Path
            d="M10 5C10 5 11 3 13 3"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
        />
    </Svg>
);

// Default tab order
const DEFAULT_TABS = [
    { id: 'planner', labelKey: 'planner', Icon: PlannerIcon },
    { id: 'cart', labelKey: 'cart', Icon: CartIcon },
    { id: 'home', labelKey: 'home', Icon: HomeIcon },
    { id: 'dishes', labelKey: 'dishes', Icon: DishesIcon },
    { id: 'ingredients', labelKey: 'ingredients', Icon: IngredientsIcon },
];

/**
 * Bottom navigation bar with draggable tab reordering.
 * @param {object} props - Component props
 * @param {string} [props.activeTab] - Currently active tab identifier
 * @param {Function} props.onTabPress - Callback when a tab is pressed
 * @returns {React.ReactElement} Rendered bottom navigation bar
 */
const BottomNav = ({ activeTab = 'home', onTabPress }) => {
    const { colors } = useTheme();
    const { t } = useTranslations(strings);
    const [tabs, setTabs] = useState(DEFAULT_TABS);
    const [draggedIndex, setDraggedIndex] = useState(null);
    const longPressTimer = useRef(null);
    const dragCancelTimer = useRef(null);
    const pan = useRef(new Animated.Value(0)).current;
    const screenWidth = Dimensions.get('window').width;
    const tabWidth = screenWidth / DEFAULT_TABS.length;

    // Refs that mirror state so PanResponder callbacks always see current values
    const draggedIndexRef = useRef(null);
    const tabsRef = useRef(DEFAULT_TABS);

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
                const reorderedTabs = savedOrder
                    .map(id => DEFAULT_TABS.find(tab => tab.id === id))
                    .filter(Boolean);

                DEFAULT_TABS.forEach(tab => {
                    if (!reorderedTabs.find(t => t.id === tab.id)) {
                        reorderedTabs.push(tab);
                    }
                });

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

    const handleLongPressStart = (index) => {
        longPressTimer.current = setTimeout(() => {
            draggedIndexRef.current = index;
            setDraggedIndex(index);
            // Auto-cancel drag after 3s of inactivity
            dragCancelTimer.current = setTimeout(cancelDrag, 3000);
        }, 500);
    };

    const handlePressOut = () => {
        if (longPressTimer.current) {
            clearTimeout(longPressTimer.current);
        }
    };

    const handleTabPress = (tabId) => {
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
                    dragCancelTimer.current = setTimeout(cancelDrag, 3000);
                }

                const currentTabs = tabsRef.current;
                const targetIndex = Math.max(0, Math.min(
                    currentTabs.length - 1,
                    Math.floor(gestureState.moveX / tabWidth),
                ));

                if (targetIndex !== currentDragIndex) {
                    const newTabs = [...currentTabs];
                    const [draggedTab] = newTabs.splice(currentDragIndex, 1);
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
                            color={isActive ? colors.primary : colors.textSecondary}
                        />
                        <Text style={[
                            styles.label,
                            { color: isActive ? colors.primary : colors.textSecondary },
                            isActive && styles.labelActive,
                        ]}>
                            {t(tab.labelKey)}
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
