import React from 'react';
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import Button from './Button';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Button', () => {
    it('renders with the given title', () => {
        const { getByText } = renderWithTheme(<Button title="Click me" onPress={() => {}} />);
        expect(getByText('Click me')).toBeTruthy();
    });

    it('calls onPress when pressed', () => {
        const onPress = jest.fn();
        const { getByText } = renderWithTheme(<Button title="Press" onPress={onPress} />);
        fireEvent.press(getByText('Press'));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('does not call onPress when disabled', () => {
        const onPress = jest.fn();
        const { getByText } = renderWithTheme(<Button title="Disabled" onPress={onPress} disabled />);
        fireEvent.press(getByText('Disabled'));
        expect(onPress).not.toHaveBeenCalled();
    });

    it('renders with variant="secondary"', () => {
        const { getByText } = renderWithTheme(<Button title="Secondary" onPress={() => {}} variant="secondary" />);
        expect(getByText('Secondary')).toBeTruthy();
    });

    it('renders with variant="outline"', () => {
        const { getByText } = renderWithTheme(<Button title="Outline" onPress={() => {}} variant="outline" />);
        expect(getByText('Outline')).toBeTruthy();
    });

    it('renders with variant="ghost"', () => {
        const { getByText } = renderWithTheme(<Button title="Later" onPress={() => {}} variant="ghost" />);
        expect(getByText('Later')).toBeTruthy();
    });

    it('shows an icon before the title', () => {
        const { getByTestId, getByText } = renderWithTheme(
            <Button title="Buy" onPress={() => {}} compact icon={<Text testID="icon">+</Text>} />,
        );
        expect(getByTestId('icon')).toBeTruthy();
        expect(getByText('Buy')).toBeTruthy();
    });
});
