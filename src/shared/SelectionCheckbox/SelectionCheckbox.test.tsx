import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SelectionCheckbox from './SelectionCheckbox';

describe('SelectionCheckbox', () => {
    it('reports whether it is checked', () => {
        const { getByTestId, rerender } = render(
            <ThemeProvider><SelectionCheckbox checked={false} testID="box" /></ThemeProvider>,
        );
        expect(getByTestId('box').props.accessibilityState).toEqual({ checked: false });
        rerender(<ThemeProvider><SelectionCheckbox checked testID="box" /></ThemeProvider>);
        expect(getByTestId('box').props.accessibilityState).toEqual({ checked: true });
    });
});
