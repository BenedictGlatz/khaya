import React from 'react';
import { render, fireEvent, waitFor, act, within } from '@testing-library/react-native';
import { getMealPlanForDate, loadAllDishes, loadAllWeekPresets, loadDynamicSlots, saveDynamicSlots, saveMealPlanItem } from '@core/storage';
import type { Dish } from '@core/storage/types';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import DietScreen from './DietScreen';

const navigation = { navigate: jest.fn() };

const oats: Dish = {
    id: 7, name: 'Oats', servings: 1, totalCalories: 400, totalProtein: 20, totalCarbs: 60, totalFat: 8, totalPrice: 1,
    ingredients: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderScreen = () => {
    const props = { navigation, route: { key: 'Diet', name: 'Diet' } } as unknown as RootScreenProps<'Diet'>;
    return render(<ThemeProvider><DietScreen {...props} /></ThemeProvider>);
};

describe('DietScreen', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(getMealPlanForDate).mockResolvedValue({});
        jest.mocked(loadAllDishes).mockResolvedValue([oats]);
        jest.mocked(loadDynamicSlots).mockResolvedValue([]);
    });

    it('shows the main meals and no snacks on a day without any', async () => {
        const { getByText, queryAllByLabelText } = renderScreen();
        expect(getByText('DietScreen:mealPlanner')).toBeTruthy();
        expect(getByText('DietScreen:breakfast')).toBeTruthy();
        // Let every load of the first render settle, so the empty result is the final one.
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        expect(loadDynamicSlots).toHaveBeenCalled();
        expect(queryAllByLabelText('MealSlotSection:deleteSnack')).toHaveLength(0);
    });

    it('pins the week and the targets on top of the scrolling meals', async () => {
        const { getByTestId, getByText } = renderScreen();
        const scroll = getByTestId('planner-scroll');
        // The pinned top is the scroll view's first child, so a swipe on it scrolls the meals.
        expect(scroll.props.stickyHeaderIndices).toEqual([0]);
        expect(within(scroll).getByText('DietScreen:dailyGoal')).toBeTruthy();
        expect(within(scroll).getByText('DietScreen:breakfast')).toBeTruthy();
        expect(getByText('DietScreen:mealPlanner')).toBeTruthy();
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 0));
        });
    });

    it('shows the snacks stored for the day', async () => {
        jest.mocked(loadDynamicSlots).mockResolvedValue(['snack1', 'snack2']);
        const { getAllByLabelText } = renderScreen();
        await waitFor(() => expect(getAllByLabelText('MealSlotSection:deleteSnack')).toHaveLength(2));
    });

    it('adds a dish picked for a slot', async () => {
        const { getAllByLabelText, findByText } = renderScreen();
        await waitFor(() => expect(loadAllDishes).toHaveBeenCalled());
        const addButtons = getAllByLabelText('MealSlotSection:addDish');
        const firstAdd = addButtons[0];
        if (!firstAdd) throw new Error('no add button');
        fireEvent.press(firstAdd);
        fireEvent.press(await findByText('Oats'));
        await waitFor(() => expect(saveMealPlanItem).toHaveBeenCalledWith(expect.any(String), 'breakfast', 7));
    });

    it('adds the first snack slot from the floating button', async () => {
        const { getByLabelText } = renderScreen();
        await waitFor(() => expect(loadDynamicSlots).toHaveBeenCalled());
        fireEvent.press(getByLabelText('DietScreen:addSnack'));
        await waitFor(() => expect(saveDynamicSlots).toHaveBeenCalledWith(expect.any(String), ['snack1']));
    });

    it('opens the preset dialog', async () => {
        const { getByText, findByText } = renderScreen();
        await waitFor(() => expect(loadAllDishes).toHaveBeenCalled());
        fireEvent.press(getByText('DietScreen:presets'));
        expect(await findByText('PresetMenuHome:weekPresets')).toBeTruthy();
        await waitFor(() => expect(loadAllWeekPresets).toHaveBeenCalled());
    });
});
