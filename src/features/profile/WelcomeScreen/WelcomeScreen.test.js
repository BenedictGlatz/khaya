import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import WelcomeScreen from './WelcomeScreen';
import { ThemeProvider } from '@theme/ThemeContext';

describe('WelcomeScreen', () => {
    const mockNavigation = {
        navigate: jest.fn(),
    };

    beforeEach(() => {
        mockNavigation.navigate.mockClear();
    });

    it('renders the title text', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen navigation={mockNavigation} /></ThemeProvider>);
        expect(getByText('welcome.title1')).toBeTruthy();
        expect(getByText('welcome.title2')).toBeTruthy();
    });

    it('renders tagline text', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen navigation={mockNavigation} /></ThemeProvider>);
        expect(getByText('welcome.tagline1')).toBeTruthy();
        expect(getByText('welcome.tagline2')).toBeTruthy();
    });

    it('navigates to ProfileSetup on "Get Started" press', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen navigation={mockNavigation} /></ThemeProvider>);
        fireEvent.press(getByText('welcome.getStarted'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('ProfileSetup');
    });

    it('offers no Login button, since there are no accounts', () => {
        const { queryByText } = render(<ThemeProvider><WelcomeScreen navigation={mockNavigation} /></ThemeProvider>);
        expect(queryByText('welcome.login')).toBeNull();
    });

    it('renders the subtitle', () => {
        const { getByText } = render(<ThemeProvider><WelcomeScreen navigation={mockNavigation} /></ThemeProvider>);
        expect(getByText('welcome.subtitle')).toBeTruthy();
    });
});
