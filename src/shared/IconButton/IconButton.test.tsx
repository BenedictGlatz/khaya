import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import IconButton from './IconButton';

describe('IconButton', () => {
    it('is a labelled button', () => {
        const onPress = jest.fn();
        const { getByRole } = render(
            <ThemeProvider><IconButton onPress={onPress} accessibilityLabel="Share"><Text>icon</Text></IconButton></ThemeProvider>,
        );
        fireEvent.press(getByRole('button', { name: 'Share' }));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('does nothing while disabled', () => {
        const onPress = jest.fn();
        const { getByRole } = render(
            <ThemeProvider><IconButton onPress={onPress} accessibilityLabel="Share" disabled><Text>icon</Text></IconButton></ThemeProvider>,
        );
        fireEvent.press(getByRole('button', { name: 'Share' }));
        expect(onPress).not.toHaveBeenCalled();
    });
});
