import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import type { MealPlanEntry } from '@core/storage/types';
import { ThemeProvider } from '@theme/ThemeContext';
import PlannedMealRow from './PlannedMealRow';
import { DISH_IMAGE_REFERENCES } from '@core/dishImage';

const meal: MealPlanEntry = {
    entryId: 'e1', dishId: 1, dishName: 'Oats', servings: 1, servingsEaten: 1.5, consumedAt: null,
    calories: 400, protein: 20, carbs: 60, fat: 8, price: 1,
};

describe('PlannedMealRow', () => {
    it('shows the dish and its portions, and reports each button', () => {
        const onToggleEaten = jest.fn();
        const onEditServings = jest.fn();
        const { getByText, getByLabelText } = render(
            <ThemeProvider>
                <PlannedMealRow slot="breakfast" meal={meal} onToggleEaten={onToggleEaten} onEditServings={onEditServings} />
            </ThemeProvider>,
        );
        expect(getByText('Oats')).toBeTruthy();
        expect(getByText('1.5×')).toBeTruthy();
        fireEvent.press(getByLabelText('PlannedMealRow:notEaten'));
        fireEvent.press(getByLabelText('PlannedMealRow:portions'));
        // The meal itself opens the same dialog as the badge: portions and fine-tuning.
        fireEvent.press(getByLabelText('PlannedMealRow:adjust'));
        expect(onToggleEaten).toHaveBeenCalledTimes(1);
        expect(onEditServings).toHaveBeenCalledTimes(2);
    });

    it('draws the dish\'s own picture when it has one', () => {
        const { getByTestId } = render(
            <ThemeProvider>
                <PlannedMealRow slot="snack1" meal={meal} image={DISH_IMAGE_REFERENCES[0]?.svg ?? null} onToggleEaten={jest.fn()} onEditServings={jest.fn()} />
            </ThemeProvider>,
        );
        expect(getByTestId('SvgXml', { includeHiddenElements: true }).props.xml).toContain('viewBox="0 0 48 48"');
    });

    it('marks an eaten meal as checked', () => {
        const { getByLabelText } = render(
            <ThemeProvider>
                <PlannedMealRow slot="breakfast" meal={{ ...meal, consumedAt: '2026-12-13T08:00:00.000Z' }} onToggleEaten={jest.fn()} onEditServings={jest.fn()} />
            </ThemeProvider>,
        );
        expect(getByLabelText('PlannedMealRow:eaten').props.accessibilityState).toEqual({ checked: true });
    });

    it('marks a tuned dish and a one-off meal, and a plain dish not at all', () => {
        const renderRow = (entry: MealPlanEntry) => render(
            <ThemeProvider>
                <PlannedMealRow slot="breakfast" meal={entry} onToggleEaten={jest.fn()} onEditServings={jest.fn()} />
            </ThemeProvider>,
        );
        expect(renderRow(meal).queryByTestId('meal-tuned')).toBeNull();
        expect(renderRow({ ...meal, tuning: { 3: 80 } }).getByTestId('meal-tuned')).toBeTruthy();
        const doener = { ...meal, dishId: null, dishName: 'Döner', oneOff: { name: 'Döner', calories: 700, protein: 35, carbs: 60, fat: 30 } };
        expect(renderRow(doener).getByTestId('meal-oneOff')).toBeTruthy();
    });

    it('shows a snack by its first letter instead of a picture', () => {
        const { getByText } = render(
            <ThemeProvider>
                <PlannedMealRow slot="snack1" meal={{ ...meal, dishName: 'banana' }} onToggleEaten={jest.fn()} onEditServings={jest.fn()} />
            </ThemeProvider>,
        );
        expect(getByText('B')).toBeTruthy();
    });
});
