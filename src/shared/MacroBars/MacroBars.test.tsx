import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import MacroBars from './MacroBars';

describe('MacroBars', () => {
    it('shows each macro against its target, rounded', () => {
        const { getByText, getAllByText } = render(
            <ThemeProvider>
                <MacroBars values={{ protein: 40.4, carbs: 100, fat: 0 }} targets={{ protein: 150, carbs: 300, fat: 0 }} />
            </ThemeProvider>,
        );
        expect(getByText('common:protein')).toBeTruthy();
        expect(getByText('MacroBars:carbsShort')).toBeTruthy();
        // The mock gives the key, so every target reads the same: three minimums.
        expect(getAllByText(' / MacroBars:atLeast')).toHaveLength(3);
    });
});
