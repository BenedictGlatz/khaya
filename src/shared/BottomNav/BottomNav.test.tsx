import React from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { loadTabOrder } from '@core/storage';
import BottomNav, { TAB_ROUTES } from './BottomNav';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

// The jest mock of react-i18next returns `<namespace>:<key>` instead of the text.
const label = (tabId: string): string => `BottomNav:${tabId}`;

// How much of a tab's active look shows, 0 to 1.
const activeLookOf = (look: { props: { style?: unknown } }): unknown =>
    (StyleSheet.flatten(look.props.style as object) as { opacity?: unknown }).opacity;

describe('BottomNav', () => {
    afterEach(() => {
        jest.mocked(loadTabOrder).mockResolvedValue(null);
    });

    it('shows all tabs in the default order', async () => {
        const { getAllByRole } = renderWithTheme(<BottomNav />);
        const labels = getAllByRole('tab').map(node => node.props.accessibilityLabel);
        expect(labels).toEqual(['training', 'planner', 'home', 'dishes', 'pantry'].map(label));
        await waitFor(() => expect(loadTabOrder).toHaveBeenCalled());
    });

    it('shows the current tab as its icon only, its name for screen readers', async () => {
        const { getByTestId } = renderWithTheme(<BottomNav activeTab="pantry" />);
        expect(activeLookOf(getByTestId('tab-pantry-active-look'))).toBe(1);
        expect(activeLookOf(getByTestId('tab-home-active-look'))).toBe(0);
        expect(getByTestId('tab-pantry').props.accessibilityState).toEqual({ selected: true });
        await waitFor(() => expect(loadTabOrder).toHaveBeenCalled());
    });

    it('draws the active icon where the circle is, whatever tab it was told (#440)', async () => {
        const { getByTestId, rerender } = renderWithTheme(<BottomNav activeTab="pantry" indicatorPosition={new Animated.Value(2)} />);
        expect(activeLookOf(getByTestId('tab-home-active-look'))).toBe(1);
        expect(activeLookOf(getByTestId('tab-pantry-active-look'))).toBe(0);
        // Halfway between two tabs both are half turned.
        rerender(<ThemeProvider><BottomNav activeTab="home" indicatorPosition={new Animated.Value(2.5)} /></ThemeProvider>);
        expect(activeLookOf(getByTestId('tab-home-active-look'))).toBeCloseTo(0.5);
        expect(activeLookOf(getByTestId('tab-dishes-active-look'))).toBeCloseTo(0.5);
        await waitFor(() => expect(loadTabOrder).toHaveBeenCalled());
    });

    it('keeps the same distance to the home indicator wherever it is drawn (#423)', async () => {
        const { toJSON } = renderWithTheme(
            <SafeAreaInsetsContext.Provider value={{ top: 47, bottom: 34, left: 0, right: 0 }}><BottomNav /></SafeAreaInsetsContext.Provider>,
        );
        const bar = toJSON();
        if (!bar || Array.isArray(bar)) throw new Error('one root expected');
        expect(bar.props.style).toContainEqual({ paddingBottom: 56 });
        await waitFor(() => expect(loadTabOrder).toHaveBeenCalled());
    });

    it('gives each tab the testID the Maestro flows tap', async () => {
        const { getByTestId } = renderWithTheme(<BottomNav />);
        for (const tabId of Object.keys(TAB_ROUTES)) {
            expect(getByTestId(`tab-${tabId}`)).toBeTruthy();
        }
        await waitFor(() => expect(loadTabOrder).toHaveBeenCalled());
    });

    it('reports the pressed tab', async () => {
        const onTabPress = jest.fn();
        const { getByText } = renderWithTheme(<BottomNav onTabPress={onTabPress} />);
        fireEvent.press(getByText(label('pantry')));
        expect(onTabPress).toHaveBeenCalledWith('pantry', ['training', 'planner', 'home', 'dishes', 'pantry']);
        await waitFor(() => expect(loadTabOrder).toHaveBeenCalled());
    });

    it('restores a saved order and adds the tabs it lacks at their place', async () => {
        jest.mocked(loadTabOrder).mockResolvedValue(['home', 'pantry', 'unknown-tab']);
        const { getAllByRole } = renderWithTheme(<BottomNav />);
        await waitFor(() => {
            const labels = getAllByRole('tab').map(node => node.props.accessibilityLabel);
            expect(labels).toEqual(['training', 'planner', 'home', 'dishes', 'pantry'].map(label));
        });
    });

    it('maps every tab to a screen', () => {
        expect(TAB_ROUTES).toEqual({
            training: 'Training',
            planner: 'Diet',
            home: 'Dashboard',
            dishes: 'Dishes',
            pantry: 'Pantry',
        });
    });
});
