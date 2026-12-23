import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import AutoSaveNote from './AutoSaveNote';

it('says that the form saves itself, or what is missing', () => {
    const { getByTestId, queryByTestId, rerender } = render(<ThemeProvider><AutoSaveNote /></ThemeProvider>);
    expect(getByTestId('auto-save-note')).toBeTruthy();
    rerender(<ThemeProvider><AutoSaveNote problem="a name" /></ThemeProvider>);
    expect(getByTestId('auto-save-problem')).toBeTruthy();
    expect(queryByTestId('auto-save-note')).toBeNull();
});
