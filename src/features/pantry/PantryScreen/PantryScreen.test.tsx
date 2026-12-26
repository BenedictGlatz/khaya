import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { getRawMealPlansForRange, loadAllDishes, loadAllIngredients } from '@core/storage';
import type { Dish, Ingredient } from '@core/storage/types';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import PantryScreen from './PantryScreen';

const navigation = { navigate: jest.fn() };
const open = () => render(<ThemeProvider><PantryScreen {...({ navigation } as unknown as RootScreenProps<'Pantry'>)} /></ThemeProvider>);
const food = (id: number, gramsInStock: number) => ({ id, name: `Food ${id}`, gramsPerPackage: 500, gramsInStock, pricePerPackage: 1, storeSection: null }) as Ingredient;

describe('PantryScreen', () => {
    it('leads to the shopping list, and says how many items are to buy', async () => {
        jest.mocked(loadAllIngredients).mockResolvedValue([food(1, 0), food(2, 0), food(3, 500)]);
        jest.mocked(loadAllDishes).mockResolvedValue([{ id: 9, name: 'Bowl', servings: 1, ingredients: [1, 2, 3].map(ingredientId => ({ ingredientId, grams: 100 })) } as Dish]);
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([{ dishId: 9 }]);
        const { getByTestId } = open();
        expect(getByTestId('screen-ingredients')).toBeTruthy();
        // The third one is in stock.
        await waitFor(() => expect(getByTestId('pantry-shopping').props.accessibilityLabel).toBe('PantryScreen:shopping, PantryScreen:items'));
        fireEvent.press(getByTestId('pantry-shopping'));
        expect(navigation.navigate).toHaveBeenCalledWith('Shopping');
    });

    it('names no number while there is nothing to buy', async () => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([]);
        const { getByTestId } = open();
        await waitFor(() => expect(getRawMealPlansForRange).toHaveBeenCalled());
        expect(getByTestId('pantry-shopping').props.accessibilityLabel).toBe('PantryScreen:shopping');
    });
});
