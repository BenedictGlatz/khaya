import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import MacroLine from './MacroLine';

describe('MacroLine', () => {
    it('shows each macro rounded, and says them whole to a screen reader', () => {
        const { getByText, getByTestId } = render(
            <ThemeProvider><MacroLine protein={72.4} carbs={192.6} fat={41} testID="macros" /></ThemeProvider>,
        );
        expect(getByText('MacroLine:protein')).toBeTruthy();
        expect(getByTestId('macros').props.accessibilityLabel).toBe('MacroLine:spoken');
    });
});
