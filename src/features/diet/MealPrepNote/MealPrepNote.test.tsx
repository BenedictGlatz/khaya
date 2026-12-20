import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { MealPrep, MealPrepRole } from '@core/calculations';
import type { Ingredient } from '@core/storage/types';
import MealPrepNote from './MealPrepNote';

// Saturday 19 to Monday 21 December 2026.
const prep: MealPrep = {
    dishId: 7, slot: 'dinner', cookDate: '2026-12-19', dates: ['2026-12-19', '2026-12-20', '2026-12-21'],
    entryIds: ['a', 'b', 'c'], portions: 3, lines: [{ ingredientId: 1, grams: 299.6 }, { ingredientId: 2, grams: 600 }],
};
const ingredients = [{ id: 1, name: 'Rice' }, { id: 2, name: 'Tofu' }] as Ingredient[];

const renderNote = (role: MealPrepRole, onSetFreshlyCooked = jest.fn()) =>
    render(
        <ThemeProvider>
            <MealPrepNote role={role} ingredients={ingredients} onSetFreshlyCooked={onSetFreshlyCooked} />
        </ThemeProvider>,
    );

describe('MealPrepNote', () => {
    it('says on the cooking day how much to cook for which days, and the grams when tapped', () => {
        renderNote({ kind: 'cook', prep });
        expect(screen.getByText('MealPrepNote:cook')).toBeTruthy();
        expect(screen.queryByTestId('meal-prep-amounts')).toBeNull();

        fireEvent.press(screen.getByTestId('meal-prep-toggle'));
        expect(screen.getByText('MealPrepNote:portions')).toBeTruthy();
        expect(screen.getByText('Rice')).toBeTruthy();
        expect(screen.getByText('Tofu')).toBeTruthy();
        expect(screen.getAllByText('MealPrepNote:grams')).toHaveLength(2);
        // No way back to a prep that does not exist.
        expect(screen.queryByTestId('meal-prep-take-from-prep')).toBeNull();
    });

    it('offers to cook a prepped meal fresh', () => {
        const onSetFreshlyCooked = jest.fn();
        renderNote({ kind: 'prepped', prep }, onSetFreshlyCooked);
        expect(screen.getByText('MealPrepNote:prepped')).toBeTruthy();
        fireEvent.press(screen.getByTestId('meal-prep-cook-fresh'));
        expect(onSetFreshlyCooked).toHaveBeenCalledWith(true);
    });

    it('offers to take a meal cooked fresh from the prep again', () => {
        const onSetFreshlyCooked = jest.fn();
        renderNote({ kind: 'fresh', previousDate: '2026-12-19' }, onSetFreshlyCooked);
        fireEvent.press(screen.getByTestId('meal-prep-take-from-prep'));
        expect(onSetFreshlyCooked).toHaveBeenCalledWith(false);

        screen.unmount();
        renderNote({ kind: 'cook', prep, previousDate: '2026-12-18' }, onSetFreshlyCooked);
        fireEvent.press(screen.getByTestId('meal-prep-take-from-prep'));
        expect(onSetFreshlyCooked).toHaveBeenLastCalledWith(false);
    });
});
