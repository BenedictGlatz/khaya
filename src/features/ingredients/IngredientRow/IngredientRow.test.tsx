import React from 'react';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { Ingredient } from '@core/storage/types';
import IngredientRow from './IngredientRow';

const tofu = {
    id: 1, name: 'Tofu', gramsPerPackage: 200, gramsInStock: 400, caloriesPer100g: 137, storeSection: '1',
} as Ingredient;

const stockText = (gramsInStock: number): string => {
    const { getByTestId } = render(
        <ThemeProvider>
            <IngredientRow ingredient={{ ...tofu, gramsInStock }} selecting={false} checked={false} onPress={jest.fn()} onLongPress={jest.fn()} />
        </ThemeProvider>,
    );
    return String(getByTestId('ingredient-stock-1').props.children);
};

describe('IngredientRow', () => {
    it('says the stock, low under a package, and empty without any', () => {
        expect(stockText(400)).toBe('IngredientRow:stock');
        expect(stockText(84)).toBe('IngredientRow:low');
        expect(stockText(0)).toBe('IngredientRow:empty');
    });
});
