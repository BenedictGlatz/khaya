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
    it('shows the name, the packages, what is still needed and the price', () => {
        const { getByText } = renderWithTheme(<CartItemRow item={oats} checked={false} onToggle={jest.fn()} />);
        expect(getByText('Oats')).toBeTruthy();
        expect(getByText('CartItemRow:packages · CartItemRow:need')).toBeTruthy();
        expect(getByText('€2.50')).toBeTruthy();
    });

    it('reports a tap with the item id', () => {
        const onToggle = jest.fn();
        const { getByText } = renderWithTheme(<CartItemRow item={oats} checked={false} onToggle={onToggle} />);
        fireEvent.press(getByText('Oats'));
        expect(onToggle).toHaveBeenCalledWith(1);
    });

    it('is checked once in the cart, and shows a dash for an unknown price', () => {
        const { getByRole, getByText } = renderWithTheme(
            <CartItemRow item={{ ...oats, pricePerPackage: 0, estimatedCost: 0 }} checked onToggle={jest.fn()} />,
        );
        expect(getByRole('checkbox').props.accessibilityState).toEqual({ checked: true });
        expect(getByText('CartItemRow:noPrice')).toBeTruthy();
    });
});
