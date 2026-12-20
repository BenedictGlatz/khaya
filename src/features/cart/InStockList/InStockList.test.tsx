import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { ShoppingItem } from '@core/calculations';
import InStockList from './InStockList';

const item = (id: number, name: string): ShoppingItem => ({
    id, name, totalGrams: 100, gramsInStock: 400, neededGrams: 0, gramsPerPackage: 500,
    packagesToBuy: 0, estimatedCost: 0, storeSection: null, pricePerPackage: 1,
});

describe('InStockList', () => {
    it('names what is there folded, and lists each with its stock when unfolded', () => {
        const { getByText, getByTestId, queryByTestId } = render(
            <ThemeProvider><InStockList items={[item(1, 'Oats'), item(2, 'Milk')]} /></ThemeProvider>,
        );
        expect(getByText('Oats, Milk')).toBeTruthy();
        expect(queryByTestId('cart-in-stock-1')).toBeNull();
        fireEvent.press(getByTestId('cart-in-stock'));
        expect(getByTestId('cart-in-stock-1')).toBeTruthy();
        expect(getByTestId('cart-in-stock-2')).toBeTruthy();
    });
});
