import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { getRawMealPlansForRange, loadAllDishes, loadAllIngredients, bulkUpdateIngredientStock } from '@core/storage';
import type { Dish, Ingredient } from '@core/storage/types';
import type { RootScreenProps } from '@navigation/types';

jest.mock('@core/share', () => ({ shareText: jest.fn().mockResolvedValue('shared') }));
import { shareText } from '@core/share';
import CartScreen from './CartScreen';
import { ThemeProvider } from '@theme/ThemeContext';

const navigation = { navigate: jest.fn() };

// The screen only uses navigation.navigate; the rest of the props is not needed.
const renderScreen = () => {
    const props = { navigation, route: { key: 'Cart', name: 'Cart' } } as unknown as RootScreenProps<'Cart'>;
    return render(<ThemeProvider><CartScreen {...props} /></ThemeProvider>);
};

const rice: Ingredient = {
    id: 1, name: 'Rice', gramsPerPackage: 1000, gramsInStock: 0, caloriesPer100g: 130, proteinPer100g: 3,
    carbsPer100g: 28, fatPer100g: 0, pricePerPackage: 3, pricePerKg: 3, storeSection: null, createdAt: '', updatedAt: '',
};
const riceBowl: Dish = {
    id: 9, name: 'Rice bowl', servings: 1, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
    totalPrice: 0, ingredients: [{ ingredientId: 1, grams: 300 }], createdAt: '', updatedAt: '',
};

describe('CartScreen', () => {
    afterEach(() => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([]);
        jest.mocked(loadAllDishes).mockResolvedValue([]);
        jest.mocked(loadAllIngredients).mockResolvedValue([]);
        navigation.navigate.mockClear();
    });

    it('shows the empty state when nothing is planned', async () => {
        const { findByText } = renderScreen();
        expect(await findByText('CartScreen:nothingToBuy')).toBeTruthy();
    });

    it('lists what the plan needs and buys the ticked items', async () => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([9]);
        jest.mocked(loadAllDishes).mockResolvedValue([riceBowl]);
        jest.mocked(loadAllIngredients).mockResolvedValue([rice]);

        const { findByText, getByText } = renderScreen();
        fireEvent.press(await findByText('Rice'));
        fireEvent.press(getByText('CartScreen:confirmPurchase'));
        fireEvent.press(getByText('common:confirm'));

        await waitFor(() =>
            expect(bulkUpdateIngredientStock).toHaveBeenCalledWith([{ id: 1, gramsInStock: 1000 }]),
        );
    });

    it('shares what is left to buy as text', async () => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([9]);
        jest.mocked(loadAllDishes).mockResolvedValue([riceBowl]);
        jest.mocked(loadAllIngredients).mockResolvedValue([rice]);

        const { findByText, getByTestId } = renderScreen();
        await findByText('Rice');
        fireEvent.press(getByTestId('cart-share'));

        await waitFor(() => expect(shareText).toHaveBeenCalled());
        expect(jest.mocked(shareText).mock.calls[0]?.[0]).toContain('- Rice: 1 × 1000 g');
    });

    it('navigates to the screen of a pressed tab', async () => {
        const { findByText, getByText } = renderScreen();
        await findByText('CartScreen:nothingToBuy');
        fireEvent.press(getByText('BottomNav:planner'));
        expect(navigation.navigate).toHaveBeenCalledWith('Diet');
    });
});
