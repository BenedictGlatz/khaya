import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import WelcomeScreen from '../../screens/WelcomeScreen';

describe('WelcomeScreen', () => {
    const mockNavigation = {
        navigate: jest.fn(),
    };

    beforeEach(() => {
        mockNavigation.navigate.mockClear();
    });

    it('renders the title text', () => {
        const { getByText } = render(<WelcomeScreen navigation={mockNavigation} />);
        expect(getByText('welcome.title1')).toBeTruthy();
        expect(getByText('welcome.title2')).toBeTruthy();
    });

    it('renders tagline text', () => {
        const { getByText } = render(<WelcomeScreen navigation={mockNavigation} />);
        expect(getByText('welcome.tagline1')).toBeTruthy();
        expect(getByText('welcome.tagline2')).toBeTruthy();
    });

    it('navigates to ProfileSetup on "Get Started" press', () => {
        const { getByText } = render(<WelcomeScreen navigation={mockNavigation} />);
        fireEvent.press(getByText('welcome.getStarted'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('ProfileSetup');
    });

    it('navigates to Dashboard on "Login" press', () => {
        const { getByText } = render(<WelcomeScreen navigation={mockNavigation} />);
        fireEvent.press(getByText('welcome.login'));
        expect(mockNavigation.navigate).toHaveBeenCalledWith('Dashboard');
    });

    it('renders the subtitle', () => {
        const { getByText } = render(<WelcomeScreen navigation={mockNavigation} />);
        expect(getByText('welcome.subtitle')).toBeTruthy();
    });
});
