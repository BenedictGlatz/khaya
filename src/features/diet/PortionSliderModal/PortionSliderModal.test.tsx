import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { Dish, Ingredient, MealPlanEntry } from '@core/storage/types';
import PortionSliderModal from './PortionSliderModal';

const bolognese: MealPlanEntry = {
    entryId: 'e1', dishId: 5, dishName: 'Bolognese', servings: 4, servingsEaten: 1,
    calories: 800, protein: 40, carbs: 90, fat: 25, price: 2, consumedAt: null,
};

const ingredient = (id: number, name: string, caloriesPer100g: number): Ingredient => ({
    id, name, caloriesPer100g, proteinPer100g: 10, carbsPer100g: 0, fatPer100g: 0,
    gramsPerPackage: 500, pricePerPackage: 1, pricePerKg: 2, gramsInStock: 0, storeSection: null, createdAt: '', updatedAt: '',
});
const ingredients = [ingredient(1, 'Pasta', 350), ingredient(2, 'Sauce', 50)];
// For 4: 125 g pasta and 200 g sauce a portion.
const bologneseDish: Dish = {
    id: 5, name: 'Bolognese', servings: 4, totalCalories: 2150, totalProtein: 130, totalCarbs: 0, totalFat: 0, totalPrice: 2.6,
    image: null, mealKind: null, ingredients: [{ ingredientId: 1, grams: 500 }, { ingredientId: 2, grams: 800 }], createdAt: '', updatedAt: '',
};

const renderModal = (meal: MealPlanEntry | null, onSave = jest.fn(), onClose = jest.fn(), dish?: Dish, onRemove = jest.fn()) => render(
    <ThemeProvider>
        <PortionSliderModal meal={meal} dish={dish} ingredients={ingredients} onSave={onSave} onClose={onClose} onRemove={onRemove} />
    </ThemeProvider>,
);

describe('PortionSliderModal', () => {
    it('starts at the meal\'s portions with its nutrition', () => {
        const { getByTestId, getByText } = renderModal(bolognese);
        expect(getByTestId('portion-value').props.children.join('')).toBe('1x');
        expect(getByText('PortionSliderModal:kcalProtein')).toBeTruthy();
    });

    it('steps by 0.1 with the buttons and saves the chosen portions', () => {
        const onSave = jest.fn();
        const { getByLabelText, getByTestId } = renderModal(bolognese, onSave);
        fireEvent.press(getByLabelText('PortionSliderModal:fewer'));
        fireEvent.press(getByLabelText('PortionSliderModal:fewer'));
        fireEvent.press(getByLabelText('PortionSliderModal:fewer'));
        fireEvent.press(getByLabelText('PortionSliderModal:more'));
        expect(getByTestId('portion-value').props.children.join('')).toBe('0.8x');
        fireEvent.press(getByTestId('portion-save'));
        expect(onSave).toHaveBeenCalledWith(0.8, null);
    });

    it('takes the meal out of the plan', () => {
        const onRemove = jest.fn();
        const onSave = jest.fn();
        const { getByTestId } = renderModal(bolognese, onSave, jest.fn(), undefined, onRemove);
        fireEvent.press(getByTestId('portion-remove'));
        expect(onRemove).toHaveBeenCalled();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('closes without saving on Cancel', () => {
        const onSave = jest.fn();
        const onClose = jest.fn();
        const { getByTestId } = renderModal(bolognese, onSave, onClose);
        fireEvent.press(getByTestId('portion-close'));
        expect(onClose).toHaveBeenCalled();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('lists one portion of the dish and saves the grams changed for this meal', () => {
        const onSave = jest.fn();
        const { getByTestId, getByText } = renderModal(bolognese, onSave, jest.fn(), bologneseDish);
        expect(getByTestId('tuning-grams-1').props.value).toBe('125');
        fireEvent.changeText(getByTestId('tuning-grams-1'), '80');
        expect(getByText('MealTuningList:changed')).toBeTruthy();
        fireEvent.press(getByTestId('portion-save'));
        expect(onSave).toHaveBeenCalledWith(1, { 1: 80 });
    });

    it('leaves an ingredient out', () => {
        const onSave = jest.fn();
        const { getAllByLabelText, getByTestId } = renderModal({ ...bolognese, tuning: { 1: 80 } }, onSave, jest.fn(), bologneseDish);
        // The second row is the sauce.
        const sauceCross = getAllByLabelText('MealTuningList:leaveOut')[1];
        if (sauceCross) fireEvent.press(sauceCross);
        fireEvent.press(getByTestId('portion-save'));
        expect(onSave).toHaveBeenCalledWith(1, { 1: 80, 2: 0 });
    });

    it('sets everything back to the dish', () => {
        const onSave = jest.fn();
        const { getByText, queryByText, getByTestId } = renderModal({ ...bolognese, tuning: { 1: 80 } }, onSave, jest.fn(), bologneseDish);
        fireEvent.press(getByText('MealTuningList:reset'));
        expect(queryByText('MealTuningList:changed')).toBeNull();
        fireEvent.press(getByTestId('portion-save'));
        expect(onSave).toHaveBeenCalledWith(1, null);
    });

    it('offers no ingredients for a one-off meal', () => {
        const doener = { ...bolognese, dishId: null, dishName: 'Döner', oneOff: { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 } };
        expect(renderModal(doener).queryByText('MealTuningList:title')).toBeNull();
    });

    it('shows nothing while no meal is open', () => {
        expect(renderModal(null).queryByTestId('portion-value')).toBeNull();
    });
});
