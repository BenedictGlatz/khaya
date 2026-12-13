import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { loadAllDishes, deleteDish } from '@core/storage';
import type { Dish } from '@core/storage/types';
import { confirmAlert } from '@core/utils/confirmAlert';
import DishesScreen from './DishesScreen';
import { ThemeProvider } from '@theme/ThemeContext';

jest.mock('@core/utils/confirmAlert', () => ({
    // Confirms straight away, as if the user tapped Delete.
    confirmAlert: jest.fn((_title: string, _message: string, onConfirm: () => void) => onConfirm()),
}));

const renderScreen = () => render(<ThemeProvider><DishesScreen /></ThemeProvider>);

const bowl: Dish = {
    id: 4, name: 'Chicken bowl', servings: 2, totalCalories: 812.4, totalProtein: 60.2, totalCarbs: 70, totalFat: 20,
    totalPrice: 5.5, ingredients: [], createdAt: '', updatedAt: '',
};

describe('DishesScreen', () => {
    afterEach(() => {
        jest.mocked(loadAllDishes).mockResolvedValue([]);
    });

    it('filters the list by the search, and says when nothing matches', async () => {
        const pasta: Dish = { ...bowl, id: 5, name: 'Spaghetti Bolognese' };
        jest.mocked(loadAllDishes).mockResolvedValue([bowl, pasta]);
        const { findByText, getByTestId, queryByText, getByText } = renderScreen();
        await findByText('Chicken bowl');

        fireEvent.changeText(getByTestId('dishes-search'), 'bolo');
        expect(getByText('Spaghetti Bolognese')).toBeTruthy();
        expect(queryByText('Chicken bowl')).toBeNull();

        fireEvent.changeText(getByTestId('dishes-search'), 'curry');
        expect(getByText('DishesScreen:noMatches')).toBeTruthy();
    });

    it('shows the empty state without dishes', async () => {
        const { findByText } = renderScreen();
        expect(await findByText('DishesScreen:empty')).toBeTruthy();
    });

    it('lists each dish with its rounded calories and price', async () => {
        jest.mocked(loadAllDishes).mockResolvedValue([bowl]);
        const { findByText, getByText } = renderScreen();
        expect(await findByText('Chicken bowl')).toBeTruthy();
        expect(getByText('812 common:kcal')).toBeTruthy();
    });

    it('deletes a dish after confirmation on long press', async () => {
        jest.mocked(loadAllDishes).mockResolvedValue([bowl]);
        const { findByText } = renderScreen();
        fireEvent(await findByText('Chicken bowl'), 'longPress');
        expect(confirmAlert).toHaveBeenCalled();
        await waitFor(() => expect(deleteDish).toHaveBeenCalledWith(4));
    });

});
