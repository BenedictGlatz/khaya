import React from 'react';
import { render, fireEvent, waitFor, act, within } from '@testing-library/react-native';
import {
    getMealPlanForDate, loadAllDishes, loadAllWeekPresets, loadDynamicSlots, saveDynamicSlots, saveMealPlanItem, setMealsConsumed,
} from '@core/storage';
import type { DayMealPlan, Dish, MealPlanEntry } from '@core/storage/types';
import { confirmAlert } from '@core/utils/confirmAlert';
import { toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import DietScreen from './DietScreen';

// The week's check box asks first: here the user always agrees.
jest.mock('@core/utils/confirmAlert', () => ({
    confirmAlert: jest.fn((_title: string, _message: string, onConfirm: () => void) => onConfirm()),
}));

const oats: Dish = {
    id: 7, name: 'Oats', servings: 1, totalCalories: 400, totalProtein: 20, totalCarbs: 60, totalFat: 8, totalPrice: 1,
    image: null, mealKind: null, ingredients: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderScreen = () => render(<ThemeProvider><DietScreen /></ThemeProvider>);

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

    it('pins the week on top of the scrolling target and meals', async () => {
        const { getByTestId, getByText } = renderScreen();
        const scroll = getByTestId('planner-scroll');
        // The pinned top is the scroll view's first child, so a swipe on it scrolls the meals.
        expect(scroll.props.stickyHeaderIndices).toEqual([0]);
        expect(within(scroll).getByText('PlanTargetCard:day')).toBeTruthy();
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

    it('adds the first snack slot, after dinner unless another meal is chosen', async () => {
        const { getByLabelText, getByTestId } = renderScreen();
        await waitFor(() => expect(loadDynamicSlots).toHaveBeenCalled());
        fireEvent.press(getByLabelText('DietScreen:addSnack'));
        fireEvent.press(getByTestId('add-snack-day'));
        await waitFor(() => expect(saveDynamicSlots).toHaveBeenCalledWith(expect.any(String), ['breakfast', 'lunch', 'dinner', 'snack1', 'supplements']));
        fireEvent.press(getByLabelText('DietScreen:addSnack'));
        fireEvent.press(getByTestId('add-snack-after-breakfast'));
        fireEvent.press(getByTestId('add-snack-day'));
        await waitFor(() => expect(saveDynamicSlots).toHaveBeenLastCalledWith(expect.any(String), ['breakfast', 'snack2', 'lunch', 'dinner', 'snack1', 'supplements']));
    });

    it('adds a snack to all seven days of the week (#367)', async () => {
        const { getByLabelText, getByTestId } = renderScreen();
        await waitFor(() => expect(loadDynamicSlots).toHaveBeenCalled());
        fireEvent.press(getByLabelText('DietScreen:addSnack'));
        fireEvent.press(getByTestId('add-snack-week'));
        await waitFor(() => expect(saveDynamicSlots).toHaveBeenCalledTimes(7));
        expect(new Set(jest.mocked(saveDynamicSlots).mock.calls.map(([date]) => date)).size).toBe(7);
    });

    describe('ticking off a day or the week (#245)', () => {
        const entry = (entryId: string, consumedAt: string | null): MealPlanEntry => ({
            entryId, dishId: 7, dishName: 'Oats', servings: 1, servingsEaten: 1, consumedAt,
            calories: 400, protein: 20, carbs: 60, fat: 8, price: 1,
        });
        // Today: breakfast ticked, lunch open. Another day of the week: dinner open.
        const today = toLocalISODate(new Date());
        const todayPlan = { breakfast: [entry('a', '2026-12-18T08:00:00.000Z')], lunch: [entry('b', null)] } as unknown as DayMealPlan;
        const otherDay = { dinner: [entry('c', null)] } as unknown as DayMealPlan;

        beforeEach(() => {
            jest.mocked(getMealPlanForDate).mockImplementation(async date => (date === today ? todayPlan : otherDay));
        });

        it('ticks every meal of the day at once, without asking', async () => {
            const { findByTestId } = renderScreen();
            const dayCheck = await findByTestId('planner-day-check');
            expect(dayCheck.props.accessibilityState).toEqual({ checked: 'mixed' });
            fireEvent.press(dayCheck);
            await waitFor(() => expect(setMealsConsumed).toHaveBeenCalledWith(['a', 'b'], true));
            expect(confirmAlert).not.toHaveBeenCalled();
        });

        it('ticks the whole week after asking, naming how many meals are still open', async () => {
            const { findByTestId, getByTestId } = renderScreen();
            fireEvent.press(getByTestId('planner-view-week'));
            // The box appears once the whole week is read (all seven days at once).
            fireEvent.press(await findByTestId('planner-week-check'));
            expect(confirmAlert).toHaveBeenCalledWith(
                'DietScreen:tickWeekTitle', 'DietScreen:tickWeekMessage', expect.any(Function), 'DietScreen:tickWeekConfirm', { danger: false, icon: 'check' },
            );
            await waitFor(() => expect(setMealsConsumed).toHaveBeenCalledWith(expect.arrayContaining(['a', 'b', 'c']), true));
        });
    });

    it('opens the vitamins and minerals from the target card, by the figures or the line below them', async () => {
        const { getByTestId, queryByTestId, findByTestId } = renderScreen();
        await waitFor(() => expect(loadAllDishes).toHaveBeenCalled());
        expect(queryByTestId('micronutrient-sheet')).toBeNull();
        fireEvent.press(getByTestId('planner-calories'));
        expect(await findByTestId('micronutrient-sheet')).toBeTruthy();
        fireEvent.press(getByTestId('micronutrient-sheet-close'));
        await waitFor(() => expect(queryByTestId('micronutrient-sheet')).toBeNull());
        fireEvent.press(getByTestId('planner-micronutrients'));
        expect(await findByTestId('micronutrient-sheet')).toBeTruthy();
    });

    it('opens the preset sheet', async () => {
        const { getByLabelText, findByText } = renderScreen();
        await waitFor(() => expect(loadAllDishes).toHaveBeenCalled());
        fireEvent.press(getByLabelText('DietScreen:presets'));
        expect(await findByText('PresetMenuModal:weekPresets')).toBeTruthy();
        await waitFor(() => expect(loadAllWeekPresets).toHaveBeenCalled());
    });
});
