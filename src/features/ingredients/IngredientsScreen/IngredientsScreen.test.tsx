import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { loadAllIngredients, deleteIngredient } from '@core/storage';
import type { Ingredient } from '@core/storage/types';
import { confirmAlert } from '@core/utils/confirmAlert';
import { tapFeedback } from '@core/haptics';
import IngredientsScreen from './IngredientsScreen';
import { ThemeProvider } from '@theme/ThemeContext';

jest.mock('@core/haptics', () => ({ tapFeedback: jest.fn() }));

jest.mock('@core/utils/confirmAlert', () => ({
    // Confirms straight away, as if the user tapped Delete.
    confirmAlert: jest.fn((_title: string, _message: string, onConfirm: () => void) => onConfirm()),
}));

const renderScreen = () => render(<ThemeProvider><IngredientsScreen /></ThemeProvider>);

const ingredient = (id: number, name: string): Ingredient => ({
    id, name, gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 100, proteinPer100g: 10, carbsPer100g: 10,
    fatPer100g: 1, pricePerPackage: 2, pricePerKg: 4, storeSection: null, createdAt: '', updatedAt: '',
});

describe('IngredientsScreen', () => {
    beforeEach(() => {
        jest.mocked(deleteIngredient).mockClear();
        jest.mocked(tapFeedback).mockClear();
    });

    afterEach(() => {
        jest.mocked(loadAllIngredients).mockResolvedValue([]);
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

    it('chooses ingredients with a long press and deletes them together after one confirmation', async () => {
        jest.mocked(loadAllIngredients).mockResolvedValue([ingredient(7, 'Oats'), ingredient(8, 'Rice'), ingredient(9, 'Milk')]);
        const { findByText, getByTestId, queryByTestId } = renderScreen();

        // A long press shows the boxes with the pressed ingredient chosen, and deletes nothing yet.
        fireEvent(await findByText('Oats'), 'longPress');
        // The switch into choosing is felt as a tick.
        expect(tapFeedback).toHaveBeenCalledTimes(1);
        expect(deleteIngredient).not.toHaveBeenCalled();
        expect(getByTestId('ingredient-check-7').props.accessibilityState).toEqual({ checked: true });
        expect(queryByTestId('ingredients-add')).toBeNull();

        // "All" shows that only some are chosen, and chooses every listed ingredient.
        const allBox = (): unknown => getByTestId('ingredients-selection-all').props.accessibilityState;
        expect(allBox()).toEqual({ checked: 'mixed' });
        fireEvent.press(getByTestId('ingredients-selection-all'));
        expect(allBox()).toEqual({ checked: true });
        // Pressed again it lets all go, and choosing stays open with Delete disabled.
        fireEvent.press(getByTestId('ingredients-selection-all'));
        expect(allBox()).toEqual({ checked: false });
        expect(getByTestId('ingredient-check-7').props.accessibilityState).toEqual({ checked: false });
        expect(getByTestId('ingredients-selection-delete').props.accessibilityState).toMatchObject({ disabled: true });
        fireEvent.press(getByTestId('ingredients-selection-all'));
        // A tap on the row itself does nothing while choosing: that space is for scrolling.
        fireEvent.press(getByTestId('ingredient-row-8'));
        expect(getByTestId('ingredient-check-8').props.accessibilityState).toEqual({ checked: true });
        // A tap on the checkbox lets one go again.
        fireEvent.press(getByTestId('ingredient-check-8'));
        expect(tapFeedback).toHaveBeenCalledTimes(5);
        expect(getByTestId('ingredient-check-8').props.accessibilityState).toEqual({ checked: false });

        fireEvent.press(getByTestId('ingredients-selection-delete'));
        expect(confirmAlert).toHaveBeenCalledWith(
            'IngredientsScreen:deleteTitle', 'IngredientsScreen:deleteSelectedConfirm', expect.any(Function),
        );
        await waitFor(() => expect(deleteIngredient).toHaveBeenCalledTimes(2));
        expect(deleteIngredient).toHaveBeenCalledWith(7);
        expect(deleteIngredient).toHaveBeenCalledWith(9);
        await waitFor(() => expect(getByTestId('ingredients-add')).toBeTruthy());
        // Let the reload after the delete finish inside act().
        await act(async () => {
            await Promise.resolve();
        });
    });

});
