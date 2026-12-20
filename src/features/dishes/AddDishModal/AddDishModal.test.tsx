import React from 'react';
import type { ReactElement } from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';
import { loadAllIngredients } from '@core/storage';
import type { Dish, Ingredient } from '@core/storage/types';
import AddDishModal from './AddDishModal';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

const oats: Ingredient = {
    id: 1, name: 'Oats', gramsPerPackage: 500, gramsInStock: 0, caloriesPer100g: 380, proteinPer100g: 13,
    carbsPer100g: 60, fatPer100g: 7, pricePerPackage: 2, pricePerKg: 4, storeSection: null, createdAt: '', updatedAt: '',
};

describe('AddDishModal', () => {
    beforeEach(() => {
        jest.mocked(loadAllIngredients).mockResolvedValue([oats]);
    });

    afterEach(() => {
        jest.mocked(loadAllIngredients).mockResolvedValue([]);
        jest.restoreAllMocks();
    });

    it('adds a picked ingredient and saves the dish', async () => {
        const onSave = jest.fn();
        const { getByText, getAllByText, getByPlaceholderText, findByText, getByTestId } = renderWithTheme(
            <AddDishModal visible onClose={jest.fn()} onSave={onSave} initialData={null} isEditing={false} />,
        );

        // Picking first also waits for the form to finish loading, which empties it.
        fireEvent.press(getByTestId('dish-add-ingredient'));
        fireEvent.press(await findByText('Oats'));
        fireEvent.changeText(getByPlaceholderText('AddDishModal:dishNamePlaceholder'), 'Porridge');

        // The totals card appears once the dish has a line; two servings halve what it shows.
        expect(getByText('DishTotalsCard:title')).toBeTruthy();
        expect(getByTestId('dish-totals-calories')).toHaveTextContent('380');
        fireEvent.press(getByTestId('dish-servings-more'));
        expect(getByTestId('dish-servings')).toHaveTextContent('2');
        expect(getByTestId('dish-totals-calories')).toHaveTextContent('190');

        // The title and the save button share the text; the button comes last.
        const createTexts = getAllByText('AddDishModal:createDish');
        fireEvent.press(createTexts[createTexts.length - 1]!);
        await waitFor(() =>
            expect(onSave).toHaveBeenCalledWith({ name: 'Porridge', servings: 2, ingredients: [{ ingredientId: 1, grams: 100 }], mealKind: null }),
        );
    });

    it('fills the form from the dish being edited', async () => {
        const dish: Dish = {
            id: 7, name: 'Porridge', servings: 3, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
            totalPrice: 0, image: null, mealKind: null, ingredients: [{ ingredientId: 1, grams: 80 }], createdAt: '', updatedAt: '',
        };
        const { findByDisplayValue, getByText } = renderWithTheme(
            <AddDishModal visible onClose={jest.fn()} onSave={jest.fn()} initialData={dish} isEditing />,
        );
        expect(await findByDisplayValue('Porridge')).toBeTruthy();
        expect(await findByDisplayValue('80')).toBeTruthy();
        expect(getByText('AddDishModal:editDish')).toBeTruthy();
    });

    it('files a dish under a meal, and back to automatic (#341)', async () => {
        const dish: Dish = {
            id: 7, name: 'Porridge', servings: 1, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
            totalPrice: 0, image: null, mealKind: 'breakfast', ingredients: [{ ingredientId: 1, grams: 80 }], createdAt: '', updatedAt: '',
        };
        const onSave = jest.fn();
        const { findByDisplayValue, getByTestId } = renderWithTheme(
            <AddDishModal visible onClose={jest.fn()} onSave={onSave} initialData={dish} isEditing />,
        );
        await findByDisplayValue('Porridge');
        expect(getByTestId('dish-category-breakfast').props.accessibilityState).toEqual({ selected: true });
        fireEvent.press(getByTestId('dish-category-lunch'));
        fireEvent.press(getByTestId('dish-save'));
        expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ mealKind: 'lunch' }));
        fireEvent.press(getByTestId('dish-category-auto'));
        fireEvent.press(getByTestId('dish-save'));
        expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ mealKind: null }));
    });

    it('offers to delete only a dish being edited', async () => {
        const dish: Dish = {
            id: 7, name: 'Porridge', servings: 3, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
            totalPrice: 0, image: null, mealKind: null, ingredients: [{ ingredientId: 1, grams: 80 }], createdAt: '', updatedAt: '',
        };
        const onDelete = jest.fn();
        const { findByDisplayValue, getByTestId, rerender, queryByTestId } = renderWithTheme(
            <AddDishModal visible onClose={jest.fn()} onSave={jest.fn()} initialData={dish} isEditing onDelete={onDelete} />,
        );
        await findByDisplayValue('Porridge');
        fireEvent.press(getByTestId('dish-delete'));
        expect(onDelete).toHaveBeenCalled();

        rerender(<ThemeProvider><AddDishModal visible onClose={jest.fn()} onSave={jest.fn()} initialData={null} isEditing={false} onDelete={onDelete} /></ThemeProvider>);
        await waitFor(() => expect(queryByTestId('dish-delete')).toBeNull());
    });

    it('takes a line out with its cross', async () => {
        const dish: Dish = {
            id: 7, name: 'Porridge', servings: 1, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0,
            totalPrice: 0, image: null, mealKind: null, ingredients: [{ ingredientId: 1, grams: 80 }], createdAt: '', updatedAt: '',
        };
        const { findByDisplayValue, getByTestId, getByText } = renderWithTheme(
            <AddDishModal visible onClose={jest.fn()} onSave={jest.fn()} initialData={dish} isEditing />,
        );
        await findByDisplayValue('80');
        fireEvent.press(getByTestId('dish-line-remove-1'));
        expect(getByText('AddDishModal:noIngredients')).toBeTruthy();
    });

    it('removes a dish picture after confirming, and keeps it when left alone', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
            buttons?.find(button => button.style === 'destructive')?.onPress?.();
        });
        const dish: Dish = {
            id: 7, name: 'Shake', servings: 1, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, totalPrice: 0,
            image: DISH_IMAGE_REFERENCES[3]?.svg ?? null, mealKind: null, ingredients: [{ ingredientId: 1, grams: 80 }], createdAt: '', updatedAt: '',
        };
        const onSave = jest.fn();
        const { findByDisplayValue, getByTestId, queryByTestId, getByText } = renderWithTheme(
            <AddDishModal visible onClose={jest.fn()} onSave={onSave} initialData={dish} isEditing />,
        );
        await findByDisplayValue('Shake');
        expect(getByText('AddDishModal:pictureHint')).toBeTruthy();

        fireEvent.press(getByTestId('dish-save'));
        expect(onSave).toHaveBeenLastCalledWith(expect.not.objectContaining({ image: expect.anything() }));

        fireEvent.press(getByTestId('dish-picture'));
        expect(queryByTestId('dish-picture')).toBeNull();
        fireEvent.press(getByTestId('dish-save'));
        expect(onSave).toHaveBeenLastCalledWith(expect.objectContaining({ image: null }));
        alertSpy.mockRestore();
    });

    it('refuses to save without a name', async () => {
        const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const onSave = jest.fn();
        const { getAllByText } = renderWithTheme(
            <AddDishModal visible onClose={jest.fn()} onSave={onSave} initialData={null} isEditing={false} />,
        );
        await waitFor(() => expect(loadAllIngredients).toHaveBeenCalled());
        const saveButtons = getAllByText('AddDishModal:createDish');
        fireEvent.press(saveButtons[saveButtons.length - 1]!);
        expect(alertSpy).toHaveBeenCalledWith('common:error', 'AddDishModal:errorName');
        expect(onSave).not.toHaveBeenCalled();
    });
});
