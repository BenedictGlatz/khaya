import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { Dish } from '@core/storage/types';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';
import NewPicturesCard from './NewPicturesCard';

const waiting = (id: number): Dish => ({
    id, name: `Dish ${id}`, servings: 1, totalCalories: 0, totalProtein: 0, totalCarbs: 0, totalFat: 0, totalPrice: 0,
    image: null, pendingImage: DISH_IMAGE_REFERENCES[0]?.svg ?? null, mealKind: null, ingredients: [], createdAt: '', updatedAt: '',
});
const renderCard = (dishes: Dish[], onAnswer = jest.fn()) => ({
    onAnswer,
    ...render(<ThemeProvider><NewPicturesCard dishes={dishes} kindOf={() => 'dinner'} onAnswer={onAnswer} /></ThemeProvider>),
});

describe('NewPicturesCard', () => {
    it('shows nothing while no picture waits', () => {
        expect(renderCard([]).queryByTestId('new-pictures')).toBeNull();
    });

    it('takes or discards one picture, without offering all for a single one', () => {
        const { getByTestId, queryByTestId, onAnswer } = renderCard([waiting(1)]);
        expect(getByTestId('SvgXml', { includeHiddenElements: true })).toBeTruthy();
        expect(queryByTestId('new-pictures-take-all')).toBeNull();
        fireEvent.press(getByTestId('new-picture-take-1'));
        expect(onAnswer).toHaveBeenLastCalledWith([1], true);
        fireEvent.press(getByTestId('new-picture-discard-1'));
        expect(onAnswer).toHaveBeenLastCalledWith([1], false);
    });

    it('takes several at once', () => {
        const { getByTestId, onAnswer } = renderCard([waiting(1), waiting(2)]);
        fireEvent.press(getByTestId('new-pictures-take-all'));
        expect(onAnswer).toHaveBeenCalledWith([1, 2], true);
    });
});
