import React from 'react';
import type { ReactElement } from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import CartItemRow from './CartItemRow';
import { ThemeProvider } from '@theme/ThemeContext';
import type { ShoppingItem } from '@core/calculations';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

const oats: ShoppingItem = {
    id: 1, name: 'Oats', totalGrams: 600, gramsInStock: 100, neededGrams: 500, gramsPerPackage: 500,
    packagesToBuy: 1, estimatedCost: 2.5, storeSection: null, pricePerPackage: 2.5,
};

describe('CartItemRow', () => {
    it('shows the name, the need, the stock and the packages to buy', () => {
        const { getByText } = renderWithTheme(<CartItemRow item={oats} checked={false} onToggle={jest.fn()} />);
        expect(getByText('Oats')).toBeTruthy();
        expect(getByText('CartItemRow:need')).toBeTruthy();
        expect(getByText('1× 500g')).toBeTruthy();
        expect(getByText('€2.50')).toBeTruthy();
    });

    it('reports a tap with the item id', () => {
        const onToggle = jest.fn();
        const { getByText } = renderWithTheme(<CartItemRow item={oats} checked={false} onToggle={onToggle} />);
        fireEvent.press(getByText('Oats'));
        expect(onToggle).toHaveBeenCalledWith(1);
    });

    it('marks an item the stock covers and ignores taps on it', () => {
        const onToggle = jest.fn();
        const covered = { ...oats, neededGrams: 0, packagesToBuy: 0, estimatedCost: 0 };
        const { getByText, queryByText } = renderWithTheme(<CartItemRow item={covered} checked={false} onToggle={onToggle} />);
        expect(getByText('CartItemRow:inStockLabel')).toBeTruthy();
        expect(queryByText('€0.00')).toBeNull();
        fireEvent.press(getByText('Oats'));
        expect(onToggle).not.toHaveBeenCalled();
    });
});
