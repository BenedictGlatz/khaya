import React from 'react';
import { render, renderHook, fireEvent, act } from '@testing-library/react-native';
import type { MaterialTopTabBarProps } from '@react-navigation/material-top-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '@theme/ThemeContext';
import { setPageTint, setRouteTint, useShownShare } from '@shared/pageTint';
import BottomBar from './BottomBar';
import PagerTabBar from './PagerTabBar';

jest.mock('@shared/pageTint', () => ({ ...jest.requireActual('@shared/pageTint'), setPageTint: jest.fn() }));

// An iPhone with a home indicator.
const SAFE_AREA = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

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
    const rootStack = { popTo: jest.fn() };
    const props = { state, navigation, position, onOrderChange: jest.fn() } as unknown as MaterialTopTabBarProps & {
        onOrderChange: () => void;
    };
    // The bar itself floats above the pages and gets what it draws from the pager's side.
    const bar = (index: number, place: 'tabs' | 'covered' = 'tabs') => (
        <SafeAreaProvider initialMetrics={SAFE_AREA}>
            <ThemeProvider>
                <PagerTabBar {...props} state={{ ...props.state, index }} tabsShown={place === 'tabs'} />
                <BottomBar place={place} navigation={rootStack} />
            </ThemeProvider>
        </SafeAreaProvider>
    );
    // The listener as it is now, for a report that arrives after the page has changed.
    const currentListener = () => positionListener;
    const movePager = (value: number) => act(() => positionListener({ value }));
    return { navigation, rootStack, movePager, bar, currentListener, ...render(bar(state.index)) };
};

const isHighlighted = (tab: { props: { accessibilityState?: { selected?: boolean } } }): boolean =>
    tab.props.accessibilityState?.selected === true;

describe('PagerTabBar', () => {
    it('opens the screen of a pressed tab', () => {
        const { getByText, navigation } = renderBar('Dashboard');
        fireEvent.press(getByText('BottomNav:planner'));
        expect(navigation.navigate).toHaveBeenCalledWith('Diet');
    });

    it('goes back to the tabs underneath from a page over them (#378)', () => {
        const { getByTestId, rerender, bar, rootStack, navigation } = renderBar('Dashboard');
        rerender(bar(2, 'covered'));
        expect(isHighlighted(getByTestId('tab-home'))).toBe(true);
        fireEvent.press(getByTestId('tab-planner'));
        expect(rootStack.popTo).toHaveBeenCalledWith('Tabs', { screen: 'Diet' });
        expect(navigation.navigate).not.toHaveBeenCalled();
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

    it('ignores a report from before the jump to another tab (#415)', () => {
        const { getByTestId, rerender, bar, currentListener } = renderBar('Dashboard');
        const beforeTheJump = currentListener();
        rerender(bar(3));
        act(() => beforeTheJump({ value: 2 }));
        expect(isHighlighted(getByTestId('tab-dishes'))).toBe(true);
        expect(isHighlighted(getByTestId('tab-home'))).toBe(false);
    });

    it('blends the strip under the status bar into the cart\'s tint as a swipe moves towards it', () => {
        act(() => setRouteTint('Cart', '#B5E550'));
        const { movePager } = renderBar('Diet');
        // Elsewhere the theme's background (dark by default), always set so iOS reads each change.
        expect(setPageTint).toHaveBeenLastCalledWith('#131210');
        const cartShown = renderHook(() => useShownShare('Cart'));
        expect(cartShown.result.current).toBe(0);
        movePager(0.5);
        expect(setPageTint).toHaveBeenLastCalledWith('#647c30');
        // Half of the cart shows, for its green header to blend in step with the strip.
        expect(cartShown.result.current).toBe(0.5);
        movePager(1);
        expect(setPageTint).toHaveBeenLastCalledWith('#b5e550');
        movePager(1.75);
        expect(setPageTint).toHaveBeenLastCalledWith('#3c4720');
        act(() => setRouteTint('Cart', null));
    });
});
