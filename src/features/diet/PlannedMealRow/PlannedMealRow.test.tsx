import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import type { MealPlanEntry } from '@core/storage/types';
import { ThemeProvider } from '@theme/ThemeContext';
import PlannedMealRow from './PlannedMealRow';

const meal: MealPlanEntry = {
    entryId: 'e1', dishId: 1, dishName: 'Oats', servings: 1, servingsEaten: 1.5, consumedAt: null,
    calories: 400, protein: 20, carbs: 60, fat: 8, price: 1,
};

describe('PlannedMealRow', () => {
    it('shows the dish and its portions, and reports each button', () => {
        const onToggleEaten = jest.fn();
        const onCycleServings = jest.fn();
        const onRemove = jest.fn();
        const { getByText, getByLabelText } = render(
            <ThemeProvider>
                <PlannedMealRow meal={meal} color="#fff" onToggleEaten={onToggleEaten} onCycleServings={onCycleServings} onRemove={onRemove} />
            </ThemeProvider>,
        );
        expect(getByText('Oats')).toBeTruthy();
        expect(getByText('1.5x')).toBeTruthy();
        fireEvent.press(getByLabelText('PlannedMealRow:notEaten'));
        fireEvent.press(getByLabelText('PlannedMealRow:portions'));
        fireEvent.press(getByLabelText('PlannedMealRow:remove'));
        expect(onToggleEaten).toHaveBeenCalledTimes(1);
        expect(onCycleServings).toHaveBeenCalledTimes(1);
        expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it('marks an eaten meal as checked', () => {
        const { getByLabelText } = render(
            <ThemeProvider>
                <PlannedMealRow meal={{ ...meal, consumedAt: '2026-12-13T08:00:00.000Z' }} color="#fff" onToggleEaten={jest.fn()} onCycleServings={jest.fn()} onRemove={jest.fn()} />
            </ThemeProvider>,
        );
        expect(getByLabelText('PlannedMealRow:eaten').props.accessibilityState).toEqual({ checked: true });
    });
});
