import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { loadAllIngredients, deleteIngredient } from '@core/storage';
import type { Ingredient } from '@core/storage/types';
import { confirmAlert } from '@core/utils/confirmAlert';
import type { RootScreenProps } from '@navigation/types';
import IngredientsScreen from './IngredientsScreen';
import { ThemeProvider } from '@theme/ThemeContext';

jest.mock('@core/utils/confirmAlert', () => ({
    // Confirms straight away, as if the user tapped Delete.
    confirmAlert: jest.fn((_title: string, _message: string, onConfirm: () => void) => onConfirm()),
}));

const navigation = { navigate: jest.fn() };

const renderScreen = () => {
    const props = { navigation, route: { key: 'Ingredients', name: 'Ingredients' } } as unknown as RootScreenProps<'Ingredients'>;
    return render(<ThemeProvider><IngredientsScreen {...props} /></ThemeProvider>);
};

const ingredient = (id: number, name: string): Ingredient => ({
    id, name, gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 100, proteinPer100g: 10, carbsPer100g: 10,
    fatPer100g: 1, pricePerPackage: 2, pricePerKg: 4, storeSection: null, createdAt: '', updatedAt: '',
});

describe('IngredientsScreen', () => {
    afterEach(() => {
        jest.mocked(loadAllIngredients).mockResolvedValue([]);
        navigation.navigate.mockClear();
    });

    it('shows the empty state without ingredients', async () => {
        const { findByText } = renderScreen();
        expect(await findByText('IngredientsScreen:empty')).toBeTruthy();
    });

    it('lists ingredients alphabetically, ignoring case', async () => {
        jest.mocked(loadAllIngredients).mockResolvedValue([ingredient(1, 'rice'), ingredient(2, 'Apple'), ingredient(3, 'banana')]);
        const { findByText, getAllByText } = renderScreen();
        await findByText('rice');
        const names = getAllByText(/^(rice|Apple|banana)$/).map(node => node.props.children);
        expect(names).toEqual(['Apple', 'banana', 'rice']);
    });

    it('deletes an ingredient after confirmation on long press', async () => {
        jest.mocked(loadAllIngredients).mockResolvedValue([ingredient(7, 'Oats')]);
        const { findByText } = renderScreen();
        fireEvent(await findByText('Oats'), 'longPress');
        expect(confirmAlert).toHaveBeenCalled();
        await waitFor(() => expect(deleteIngredient).toHaveBeenCalledWith(7));
        // Let the reload after the delete finish inside act().
        await act(async () => {
            await Promise.resolve();
        });
    });

    it('navigates to the screen of a pressed tab', async () => {
        const { findByText, getByText } = renderScreen();
        await findByText('IngredientsScreen:empty');
        fireEvent.press(getByText('BottomNav:home'));
        expect(navigation.navigate).toHaveBeenCalledWith('Dashboard');
    });
});
