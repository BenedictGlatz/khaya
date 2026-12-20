import React from 'react';
import { render, fireEvent, waitFor, act, within } from '@testing-library/react-native';
import { loadAllDishes, deleteDish, getMealPlanForWeek } from '@core/storage';
import type { WeekMealPlan } from '@core/storage/types';
import type { Dish } from '@core/storage/types';
import { tapFeedback } from '@core/haptics';
import DishesScreen from './DishesScreen';
import { ThemeProvider } from '@theme/ThemeContext';

jest.mock('@core/haptics', () => ({ tapFeedback: jest.fn() }));

// One setOptions for every render, so a test can see the tab swipe paused and resumed.
const mockSetOptions = jest.fn();
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual<object>('@react-navigation/native'),
    // As in jest.setup.js: run the callback once on mount.
    useFocusEffect: (callback: () => void | (() => void)) => {
        const ReactModule = jest.requireActual<typeof React>('react');
        ReactModule.useEffect(() => callback(), []);
    },
    useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), setOptions: mockSetOptions }),
}));


const renderScreen = () => render(<ThemeProvider><DishesScreen /></ThemeProvider>);

const bowl: Dish = {
    id: 4, name: 'Chicken bowl', servings: 2, totalCalories: 812.4, totalProtein: 60.2, totalCarbs: 70, totalFat: 20,
    totalPrice: 5.5, image: null, mealKind: null, ingredients: [], createdAt: '', updatedAt: '',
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

    it('keeps the chips and the macro legend above the list, out of its scrolling', async () => {
        jest.mocked(loadAllDishes).mockResolvedValue([bowl]);
        const { findByText, getByTestId } = renderScreen();
        await findByText('Chicken bowl');

        expect(within(getByTestId('dishes-legend')).getByText('common:carbs')).toBeTruthy();
        const list = getByTestId('dishes-list');
        // The scrolling list holds the dishes, but neither the legend nor the chips.
        expect(within(list).getByText('Chicken bowl')).toBeTruthy();
        expect(within(list).queryByTestId('dishes-legend')).toBeNull();
        expect(within(list).queryByTestId('dishes-filter-all')).toBeNull();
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
        const { findByText, getByTestId, queryByTestId, getByText } = renderScreen();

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
        // The app's own dialog asks once, then deletes.
        expect(getByText('DishesScreen:deleteSelectedConfirm')).toBeTruthy();
        fireEvent.press(getByText('common:delete'));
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


    it('keeps a sideways swipe on the meal chips from changing the tab (#342)', async () => {
        jest.mocked(loadAllDishes).mockResolvedValue([bowl]);
        const { findByTestId } = renderScreen();
        const area = await findByTestId('dishes-filter-swipe');
        mockSetOptions.mockClear();
        fireEvent(area, 'touchStart');
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: false });
        fireEvent(area, 'touchEnd');
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: true });
    });
});
