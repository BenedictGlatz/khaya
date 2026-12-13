import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { getMealPlanForDate, loadAllDishes, loadAllWeekPresets, saveDynamicSlots, saveMealPlanItem } from '@core/storage';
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
    });

    it('shows the main meals and the two default snacks', async () => {
        const { getByText, getAllByLabelText } = renderScreen();
        expect(getByText('DietScreen:mealPlanner')).toBeTruthy();
        expect(getByText('DietScreen:breakfast')).toBeTruthy();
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

    it('adds a third snack slot from the floating button', async () => {
        const { getByLabelText } = renderScreen();
        await waitFor(() => expect(getMealPlanForDate).toHaveBeenCalled());
        fireEvent.press(getByLabelText('DietScreen:addSnack'));
        await waitFor(() => expect(saveDynamicSlots).toHaveBeenCalledWith(expect.any(String), ['snack1', 'snack2', 'snack3']));
    });

    it('opens the preset dialog', async () => {
        const { getByText, findByText } = renderScreen();
        await waitFor(() => expect(loadAllDishes).toHaveBeenCalled());
        fireEvent.press(getByText('DietScreen:presets'));
        expect(await findByText('PresetMenuHome:weekPresets')).toBeTruthy();
        await waitFor(() => expect(loadAllWeekPresets).toHaveBeenCalled());
    });
});
