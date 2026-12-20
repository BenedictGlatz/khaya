import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { Dish } from '@core/storage/types';
import DishPickerModal from './DishPickerModal';

const dish = (id: number, name: string): Dish => ({
    id, name, servings: 1, totalCalories: 500, totalProtein: 30, totalCarbs: 50, totalFat: 10, totalPrice: 2,
    image: null, mealKind: null, ingredients: [], createdAt: '', updatedAt: '',
});

const renderPicker = (onSelect = jest.fn()) => render(
    <ThemeProvider>
        <DishPickerModal
            visible
            slot="dinner"
            slotLabel="Dinner"
            dishes={[dish(1, 'Muesli'), dish(2, 'Curry')]}
            usualMeals={new Map([[1, 'breakfast' as const], [2, 'dinner' as const]])}
            onSelect={onSelect}
            onOneOff={jest.fn()}
            onClose={jest.fn()}
        />
    </ThemeProvider>,
);

describe('DishPickerModal', () => {
    it('lists the dishes usual for the slot first, then the others', () => {
        const { getByText } = renderPicker();
        expect(getByText('DishPickerModal:usual')).toBeTruthy();
        expect(getByText('DishPickerModal:others')).toBeTruthy();
    });

    it('filters by the search and plans the tapped dish', () => {
        const onSelect = jest.fn();
        const { getByTestId, queryByTestId } = renderPicker(onSelect);
        fireEvent.changeText(getByTestId('picker-search'), 'cur');
        expect(queryByTestId('picker-dish-1')).toBeNull();
        fireEvent.press(getByTestId('picker-dish-2'));
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
    });
});
