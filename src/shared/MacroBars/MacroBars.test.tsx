import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import MacroBars from './MacroBars';

describe('MacroBars', () => {
    it('shows each macro against its target, rounded', () => {
        const { getByText } = render(
            <ThemeProvider>
                <MacroBars values={{ protein: 40.4, carbs: 100, fat: 0 }} targets={{ protein: 150, carbs: 300, fat: 0 }} />
            </ThemeProvider>,
        );
        expect(getByText('common:protein')).toBeTruthy();
        expect(getByText('MacroBars:carbsShort')).toBeTruthy();
        expect(getByText(' / 150 g')).toBeTruthy();
        expect(getByText(' / 0 g')).toBeTruthy();
    });
});
