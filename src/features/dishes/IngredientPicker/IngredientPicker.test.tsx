import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { Ingredient } from '@core/storage/types';
import IngredientPicker from './IngredientPicker';

const ingredient = (id: number, name: string, caloriesPer100g: number): Ingredient => ({
    id,
    name,
    gramsPerPackage: 500,
    gramsInStock: 0,
    caloriesPer100g,
    proteinPer100g: 0,
    carbsPer100g: 0,
    fatPer100g: 0,
    pricePerPackage: 0,
    pricePerKg: 0,
    storeSection: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
});

const INGREDIENTS = [ingredient(1, 'Soja Hack', 363), ingredient(2, 'Sojamilch', 46), ingredient(3, 'Rice', 130)];

const renderPicker = (addedIds: number[] = []) => {
    const onPick = jest.fn();
    const onClose = jest.fn();
    const screen = render(
        <ThemeProvider>
            <IngredientPicker ingredients={INGREDIENTS} addedIds={new Set(addedIds)} onPick={onPick} onClose={onClose} />
        </ThemeProvider>,
    );
    return { ...screen, onPick, onClose };
};

describe('IngredientPicker', () => {
    it('picks a tapped ingredient', () => {
        const { getByTestId, onPick } = renderPicker();
        fireEvent.press(getByTestId('ingredient-picker-row-3'));
        expect(onPick).toHaveBeenCalledWith(INGREDIENTS[2]);
    });

    it('narrows the list to what is searched', () => {
        const { getByTestId, queryByTestId } = renderPicker();
        fireEvent.changeText(getByTestId('ingredient-picker-search'), 'soja');
        expect(queryByTestId('ingredient-picker-row-1')).not.toBeNull();
        expect(queryByTestId('ingredient-picker-row-2')).not.toBeNull();
        expect(queryByTestId('ingredient-picker-row-3')).toBeNull();
    });

    it('says so when nothing matches', () => {
        const { getByTestId, getByText } = renderPicker();
        fireEvent.changeText(getByTestId('ingredient-picker-search'), 'xyz');
        expect(getByText('IngredientPicker:noMatch')).toBeTruthy();
    });

    it('marks an ingredient the dish has and does not pick it again', () => {
        const { getByTestId, getAllByText, onPick } = renderPicker([1]);
        expect(getAllByText('IngredientPicker:added')).toHaveLength(1);
        fireEvent.press(getByTestId('ingredient-picker-row-1'));
        expect(onPick).not.toHaveBeenCalled();
    });

    it('closes with its button', () => {
        const { getByTestId, onClose } = renderPicker();
        fireEvent.press(getByTestId('ingredient-picker-close'));
        expect(onClose).toHaveBeenCalled();
    });
});
