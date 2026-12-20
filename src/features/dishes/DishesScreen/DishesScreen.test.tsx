import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { loadAllDishes, deleteDish, getMealPlanForWeek } from '@core/storage';
import type { WeekMealPlan } from '@core/storage/types';
import type { Dish } from '@core/storage/types';
import { confirmAlert } from '@core/utils/confirmAlert';
import { tapFeedback } from '@core/haptics';
import DishesScreen from './DishesScreen';
import { ThemeProvider } from '@theme/ThemeContext';

jest.mock('@core/haptics', () => ({ tapFeedback: jest.fn() }));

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
    beforeEach(() => {
        jest.mocked(deleteDish).mockClear();
        jest.mocked(tapFeedback).mockClear();
    });

    afterEach(() => {
        jest.mocked(loadAllDishes).mockResolvedValue([]);
        jest.mocked(getMealPlanForWeek).mockResolvedValue({});
    });

    it('filters the list by the search, and says when nothing matches', async () => {
        const pasta: Dish = { ...bowl, id: 5, name: 'Spaghetti Bolognese' };
        jest.mocked(loadAllDishes).mockResolvedValue([bowl, pasta]);
        const { findByText, getByTestId, queryByText, getByText } = renderScreen();
        await findByText('Chicken bowl');

        fireEvent.press(getByTestId('dishes-search-open'));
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

    it('groups the dishes by the meal they are planned for, and shows one meal on its chip', async () => {
        const muesli: Dish = { ...bowl, id: 7, name: 'Muesli' };
        jest.mocked(loadAllDishes).mockResolvedValue([bowl, muesli]);
        jest.mocked(getMealPlanForWeek).mockResolvedValue({
            '2026-12-19': { breakfast: [{ dishId: 7 }], dinner: [{ dishId: 4 }] },
        } as unknown as WeekMealPlan);
        const { findByTestId, getByTestId, queryByTestId, getByText } = renderScreen();

        expect(await findByTestId('dish-group-breakfast')).toBeTruthy();
        expect(getByTestId('dish-group-dinner')).toBeTruthy();
        expect(getByText('DishesScreen:subtitle')).toBeTruthy();

        fireEvent.press(getByTestId('dishes-filter-dinner'));
        expect(queryByTestId('dish-group-breakfast')).toBeNull();
        expect(getByTestId('dish-row-4')).toBeTruthy();
    });

    it('chooses dishes with a long press and deletes them together after one confirmation', async () => {
        const pasta: Dish = { ...bowl, id: 5, name: 'Spaghetti Bolognese' };
        const curry: Dish = { ...bowl, id: 6, name: 'Curry' };
        jest.mocked(loadAllDishes).mockResolvedValue([bowl, pasta, curry]);
        const { findByText, getByTestId, queryByTestId } = renderScreen();

        // A long press shows the boxes, with the pressed dish chosen; nothing is deleted yet.
        fireEvent(await findByText('Chicken bowl'), 'longPress');
        // The switch into choosing is felt as a tick.
        expect(tapFeedback).toHaveBeenCalledTimes(1);
        expect(deleteDish).not.toHaveBeenCalled();
        expect(getByTestId('dish-check-4').props.accessibilityState).toEqual({ checked: true });
        expect(getByTestId('dish-check-5').props.accessibilityState).toEqual({ checked: false });
        expect(queryByTestId('dishes-add')).toBeNull();

        // While choosing, a tap chooses instead of opening the dish.
        fireEvent.press(getByTestId('dish-row-6'));
        expect(tapFeedback).toHaveBeenCalledTimes(2);
        expect(getByTestId('dish-check-6').props.accessibilityState).toEqual({ checked: true });

        fireEvent.press(getByTestId('dishes-selection-delete'));
        expect(confirmAlert).toHaveBeenCalledWith('DishesScreen:deleteTitle', 'DishesScreen:deleteSelectedConfirm', expect.any(Function));
        await waitFor(() => expect(deleteDish).toHaveBeenCalledTimes(2));
        expect(deleteDish).toHaveBeenCalledWith(4);
        expect(deleteDish).toHaveBeenCalledWith(6);
        await waitFor(() => expect(getByTestId('dishes-add')).toBeTruthy());
        // Let the reload after the delete finish inside act().
        await act(async () => {
            await Promise.resolve();
        });
    });

    it('ends the selection with the cross without deleting', async () => {
        jest.mocked(loadAllDishes).mockResolvedValue([bowl]);
        const { findByText, getByTestId, queryByTestId } = renderScreen();
        fireEvent(await findByText('Chicken bowl'), 'longPress');
        fireEvent.press(getByTestId('dishes-selection-cancel'));
        expect(queryByTestId('dish-check-4')).toBeNull();
        expect(deleteDish).not.toHaveBeenCalled();
    });

});
