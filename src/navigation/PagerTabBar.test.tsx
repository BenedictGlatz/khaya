import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import { ThemeProvider } from '@theme/ThemeContext';
import PagerTabBar from './PagerTabBar';

// The bar only reads the routes, the focused index and the pager position, and calls navigate.
const renderBar = (focused: string) => {
    const navigation = { navigate: jest.fn() };
    const names = ['Diet', 'Cart', 'Dashboard', 'Dishes', 'Ingredients'];
    const state = { index: names.indexOf(focused), routes: names.map(name => ({ key: name, name })) };
    let positionListener: (event: { value: number }) => void = () => undefined;
    const position = {
        interpolate: () => 0,
        addListener: (listener: typeof positionListener) => { positionListener = listener; return 'listener'; },
        removeListener: jest.fn(),
    };
    const props = { state, navigation, position, onOrderChange: jest.fn() } as unknown as MaterialTopTabBarProps & {
        onOrderChange: () => void;
    };
    const movePager = (value: number) => act(() => positionListener({ value }));
    return { navigation, movePager, ...render(<ThemeProvider><PagerTabBar {...props} /></ThemeProvider>) };
};

const isHighlighted = (tab: { findByType: (type: typeof Text) => { props: { style: unknown } } }): boolean =>
    JSON.stringify(tab.findByType(Text).props.style).includes('"fontWeight":"600"');

describe('PagerTabBar', () => {
    it('opens the screen of a pressed tab', () => {
        const { getByText, navigation } = renderBar('Dashboard');
        fireEvent.press(getByText('BottomNav:planner'));
        expect(navigation.navigate).toHaveBeenCalledWith('Diet');
    });

    it('highlights the tab whose screen is on display', () => {
        const { getByTestId } = renderBar('Cart');
        expect(isHighlighted(getByTestId('tab-cart'))).toBe(true);
        expect(isHighlighted(getByTestId('tab-home'))).toBe(false);
    });

    it('moves the highlight once a swipe passes halfway', () => {
        const { getByTestId, movePager } = renderBar('Dashboard');
        movePager(2.4);
        expect(isHighlighted(getByTestId('tab-home'))).toBe(true);
        movePager(2.6);
        expect(isHighlighted(getByTestId('tab-dishes'))).toBe(true);
        expect(isHighlighted(getByTestId('tab-home'))).toBe(false);
    });
});
