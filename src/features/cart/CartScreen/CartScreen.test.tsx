import React from 'react';
import { ScrollView } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { getRawMealPlansForRange, loadAllDishes, loadAllIngredients, bulkUpdateIngredientStock } from '@core/storage';
import type { Dish, Ingredient } from '@core/storage/types';

jest.mock('@core/share', () => ({ shareText: jest.fn().mockResolvedValue('shared') }));
import { shareText } from '@core/share';
jest.mock('@shared/TopFade', () => ({ setTopFadeHidden: jest.fn() }));
import { setTopFadeHidden } from '@shared/TopFade';
import CartScreen from './CartScreen';
import { ThemeProvider } from '@theme/ThemeContext';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const metrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const renderScreen = () => render(
    <SafeAreaProvider initialMetrics={metrics}><ThemeProvider><CartScreen /></ThemeProvider></SafeAreaProvider>,
);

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
    });

    it('shows the empty state when nothing is planned', async () => {
        const { findByText } = renderScreen();
        expect(await findByText('CartScreen:nothingToBuy')).toBeTruthy();
    });

    it('lists what the plan needs and buys the ticked items', async () => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([{ dishId: 9 }]);
        jest.mocked(loadAllDishes).mockResolvedValue([riceBowl]);
        jest.mocked(loadAllIngredients).mockResolvedValue([rice]);

        const { findByText, getByText, getByTestId } = renderScreen();
        fireEvent.press(await findByText('Rice'));
        // Ticked, it moves to the group of what is in the cart.
        expect(getByText('CartScreen:inCart')).toBeTruthy();
        fireEvent.press(getByTestId('cart-confirm'));
        fireEvent.press(getByText('common:confirm'));

        await waitFor(() =>
            expect(bulkUpdateIngredientStock).toHaveBeenCalledWith([{ id: 1, gramsInStock: 1000 }]),
        );
    });

    it('counts what is in stock apart from what is to buy', async () => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([{ dishId: 9 }]);
        jest.mocked(loadAllDishes).mockResolvedValue([riceBowl]);
        jest.mocked(loadAllIngredients).mockResolvedValue([{ ...rice, gramsInStock: 500 }]);

        const { findByTestId, queryByTestId } = renderScreen();
        expect(await findByTestId('cart-in-stock')).toBeTruthy();
        expect(queryByTestId('cart-item-1')).toBeNull();
        expect(queryByTestId('cart-confirm')).toBeNull();
    });

    it('shares what is left to buy as text', async () => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([{ dishId: 9 }]);
        jest.mocked(loadAllDishes).mockResolvedValue([riceBowl]);
        jest.mocked(loadAllIngredients).mockResolvedValue([rice]);

        const { findByText, getByTestId } = renderScreen();
        await findByText('Rice');
        fireEvent.press(getByTestId('cart-share'));

        await waitFor(() => expect(shareText).toHaveBeenCalled());
        expect(jest.mocked(shareText).mock.calls[0]?.[0]).toContain('- Rice: 1 × 1000 g');
    });

    it('hides the fade at the top while the hero is in view', async () => {
        jest.mocked(getRawMealPlansForRange).mockResolvedValue([{ dishId: 9 }]);
        jest.mocked(loadAllDishes).mockResolvedValue([riceBowl]);
        jest.mocked(loadAllIngredients).mockResolvedValue([rice]);

        const { findByText, getByTestId, UNSAFE_getByType } = renderScreen();
        await findByText('Rice');
        fireEvent(getByTestId('cart-hero'), 'layout', { nativeEvent: { layout: { height: 300 } } });
        const list = UNSAFE_getByType(ScrollView);

        fireEvent.scroll(list, { nativeEvent: { contentOffset: { y: 0 } } });
        expect(setTopFadeHidden).toHaveBeenLastCalledWith(true);

        // Scrolled past the hero, the list runs under the status bar again: fade it.
        fireEvent.scroll(list, { nativeEvent: { contentOffset: { y: 400 } } });
        expect(setTopFadeHidden).toHaveBeenLastCalledWith(false);
    });

});
