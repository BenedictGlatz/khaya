import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import type { RootScreenProps } from '@navigation/types';
import WelcomeScreen from './WelcomeScreen';
import { ThemeProvider } from '@theme/ThemeContext';

describe('WelcomeScreen', () => {
    const mockNavigation = {
        navigate: jest.fn(),
    };
    // The screen only uses navigation.navigate; the rest of the props is not needed.
    const props = { navigation: mockNavigation, route: { key: 'Welcome', name: 'Welcome' } } as unknown as RootScreenProps<'Welcome'>;

    beforeEach(() => {
        mockNavigation.navigate.mockClear();
    });

    it('renders the title text', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen {...props} /></ThemeProvider>);
        expect(getByText('WelcomeScreen:title1')).toBeTruthy();
        expect(getByText('WelcomeScreen:title2')).toBeTruthy();
    });

    it('renders tagline text', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen {...props} /></ThemeProvider>);
        expect(getByText('WelcomeScreen:tagline1')).toBeTruthy();
        expect(getByText('WelcomeScreen:tagline2')).toBeTruthy();
    });

    it('navigates to ProfileSetup on "Get Started" press', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen {...props} /></ThemeProvider>);
        fireEvent.press(getByText('WelcomeScreen:getStarted'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('ProfileSetup');
    });

    it('offers no Login button, since there are no accounts', () => {
        const { queryByText } = render(<ThemeProvider><WelcomeScreen {...props} /></ThemeProvider>);
        expect(queryByText('WelcomeScreen:login')).toBeNull();
    });

    it('renders the subtitle', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen {...props} /></ThemeProvider>);
        expect(getByText('WelcomeScreen:subtitle')).toBeTruthy();
    });
});
