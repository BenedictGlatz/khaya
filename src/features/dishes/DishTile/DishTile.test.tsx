import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { Dish } from '@core/storage/types';
import DishTile from './DishTile';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';

const dish: Dish = {
    id: 3, name: 'banana', servings: 2, totalCalories: 1461.4, totalProtein: 72, totalCarbs: 150, totalFat: 40,
    totalPrice: 4, image: null, mealKind: null, ingredients: [], createdAt: '', updatedAt: '',
};

const renderTile = (meal: 'dinner' | 'snack', selecting = false) => {
    const onPress = jest.fn();
    const screen = render(
        <ThemeProvider>
            <DishTile dish={dish} meal={meal} selecting={selecting} checked={false} onPress={onPress} onLongPress={jest.fn()} />
        </ThemeProvider>,
    );
    return { ...screen, onPress };
};

describe('DishTile', () => {
    it('draws the dish\'s own picture in place of the meal\'s', () => {
        const { getByTestId, queryByText } = render(
            <ThemeProvider>
                <DishTile dish={{ ...dish, image: DISH_IMAGE_REFERENCES[3]?.svg ?? null }} meal="snack" selecting={false} checked={false} onPress={jest.fn()} onLongPress={jest.fn()} />
            </ThemeProvider>,
        );
        expect(getByTestId('SvgXml', { includeHiddenElements: true })).toBeTruthy();
        // The snack's letter gives way to the picture.
        expect(queryByText('B')).toBeNull();
    });

    it('shows the name, the calories, the protein and the portions, and opens on a tap', () => {
        const { getByText, getByTestId, onPress } = renderTile('dinner');
        expect(getByText('banana')).toBeTruthy();
        expect(getByText('DishTile:protein')).toBeTruthy();
        expect(getByText('DishTile:servings')).toBeTruthy();
        fireEvent.press(getByTestId('dish-row-3'));
        expect(onPress).toHaveBeenCalled();
    });

    it('shows a snack by its first letter, and the box instead of the portions while choosing', () => {
        const { getByText, queryByText, getByTestId } = renderTile('snack', true);
        expect(getByText('B')).toBeTruthy();
        expect(queryByText('DishTile:servings')).toBeNull();
        expect(getByTestId('dish-check-3')).toBeTruthy();
    });
});
