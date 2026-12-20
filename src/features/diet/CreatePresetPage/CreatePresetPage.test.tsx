import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import type { Dish } from '@core/storage/types';
import { ThemeProvider } from '@theme/ThemeContext';
import { buildWeek } from '@features/diet/plannerWeek';
import CreatePresetPage from './CreatePresetPage';

const oats: Dish = {
    id: 7, name: 'Oats', servings: 1, totalCalories: 400, totalProtein: 20, totalCarbs: 60, totalFat: 8, totalPrice: 1,
    image: null, mealKind: null, ingredients: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderPage = (weekStartDay: number, onSave = jest.fn(), onBack = jest.fn()) => render(
    <ThemeProvider>
        <CreatePresetPage
            visible
            week={buildWeek(weekStartDay, 0, new Date(2026, 11, 13))}
            dishes={[oats]}
            usualMeals={new Map()}
            isBusy={false}
            onSave={onSave}
            onBack={onBack}
        />
    </ThemeProvider>,
);

describe('CreatePresetPage', () => {
    it('labels the day chips after the displayed week, so a Sunday week starts with Sunday', () => {
        const { getAllByRole } = renderPage(0);
        const chips = getAllByRole('tab');
        expect(chips).toHaveLength(7);
        expect(chips[0]).toHaveTextContent('common:weekday_sun');
        expect(chips[1]).toHaveTextContent('common:weekday_mon');
    });

    it('saves the dishes picked from the dish sheet under the given name', () => {
        const onSave = jest.fn();
        const { getByTestId } = renderPage(1, onSave);
        fireEvent.changeText(getByTestId('preset-create-name'), '  Cut week ');
        fireEvent.press(getByTestId('draft-add-breakfast'));
        fireEvent.press(getByTestId('picker-dish-7'));
        expect(getByTestId('draft-dish-breakfast-0')).toHaveTextContent(/Oats/);
        fireEvent.press(getByTestId('preset-create-save'));
        expect(onSave).toHaveBeenCalledWith('Cut week', { '0': { breakfast: [7] } });
    });

    it('offers no meal without a dish in the picker, since a preset holds dishes only', () => {
        const { getByTestId, queryByTestId } = renderPage(1);
        fireEvent.press(getByTestId('draft-add-lunch'));
        expect(getByTestId('picker-dish-7')).toBeTruthy();
        expect(queryByTestId('picker-one-off')).toBeNull();
    });

    it('removes a dish again with its cross and shows the empty slot', () => {
        const { getByTestId, queryByTestId, getAllByText } = renderPage(1);
        const emptySlots = getAllByText('CreatePresetPage:noDishes').length;
        fireEvent.press(getByTestId('draft-add-dinner'));
        fireEvent.press(getByTestId('picker-dish-7'));
        expect(getAllByText('CreatePresetPage:noDishes')).toHaveLength(emptySlots - 1);
        fireEvent.press(getByTestId('draft-remove-dinner-0'));
        expect(queryByTestId('draft-dish-dinner-0')).toBeNull();
        expect(getAllByText('CreatePresetPage:noDishes')).toHaveLength(emptySlots);
    });

    it('keeps each day apart and marks a day that holds dishes', () => {
        const { getByTestId, queryByTestId } = renderPage(1);
        fireEvent.press(getByTestId('draft-add-breakfast'));
        fireEvent.press(getByTestId('picker-dish-7'));
        fireEvent.press(getByTestId('preset-day-2'));
        expect(queryByTestId('draft-dish-breakfast-0')).toBeNull();
        fireEvent.press(getByTestId('preset-day-0'));
        expect(getByTestId('draft-dish-breakfast-0')).toBeTruthy();
    });

    it('adds a snack slot that can be deleted again', () => {
        const { getByTestId, queryByLabelText, getByLabelText } = renderPage(1);
        expect(queryByLabelText('CreatePresetPage:deleteSnack')).toBeNull();
        fireEvent.press(getByTestId('preset-create-add-snack'));
        fireEvent.press(getByLabelText('CreatePresetPage:deleteSnack'));
        expect(queryByLabelText('CreatePresetPage:deleteSnack')).toBeNull();
    });

    it('cannot save without a name, and goes back with the back button', () => {
        const onSave = jest.fn();
        const onBack = jest.fn();
        const { getByTestId } = renderPage(1, onSave, onBack);
        fireEvent.press(getByTestId('preset-create-save'));
        expect(onSave).not.toHaveBeenCalled();
        fireEvent.press(getByTestId('preset-create-back'));
        expect(onBack).toHaveBeenCalled();
    });
});
