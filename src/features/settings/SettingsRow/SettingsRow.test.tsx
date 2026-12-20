import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SettingsRow from './SettingsRow';

describe('SettingsRow', () => {
    it('shows its title and hint and acts on a tap', () => {
        const onPress = jest.fn();
        const { getByText, getByRole } = render(
            <ThemeProvider><SettingsRow icon={null} title="Export" hint="Saves a file" onPress={onPress} /></ThemeProvider>,
        );
        expect(getByText('Saves a file')).toBeTruthy();
        fireEvent.press(getByRole('button', { name: 'Export' }));
        expect(onPress).toHaveBeenCalled();
    });

    it('shows what it is given on the right instead of the arrow', () => {
        const { getByText, queryByTestId } = render(
            <ThemeProvider><SettingsRow icon={null} title="Cloud" onPress={jest.fn()} trailing={<Text>Up to date</Text>} /></ThemeProvider>,
        );
        expect(getByText('Up to date')).toBeTruthy();
        expect(queryByTestId('Svg', { includeHiddenElements: true })).toBeNull();
    });
});
