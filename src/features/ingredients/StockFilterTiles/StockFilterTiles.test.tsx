import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import StockFilterTiles from './StockFilterTiles';

describe('StockFilterTiles', () => {
    it('chooses a filter, and goes back to all from the chosen one', () => {
        const onSelect = jest.fn();
        const { getByTestId, rerender } = render(
            <ThemeProvider><StockFilterTiles counts={{ all: 5, low: 2, empty: 1 }} selected="all" onSelect={onSelect} /></ThemeProvider>,
        );
        fireEvent.press(getByTestId('ingredients-filter-low'));
        expect(onSelect).toHaveBeenLastCalledWith('low');
        rerender(<ThemeProvider><StockFilterTiles counts={{ all: 5, low: 2, empty: 1 }} selected="low" onSelect={onSelect} /></ThemeProvider>);
        fireEvent.press(getByTestId('ingredients-filter-low'));
        expect(onSelect).toHaveBeenLastCalledWith('all');
    });
});
