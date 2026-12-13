import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import type { Dish } from '@core/storage/types';
import { ThemeProvider } from '@theme/ThemeContext';
import { buildWeek } from '@features/diet/plannerWeek';
import CreatePresetPage from './CreatePresetPage';

const oats: Dish = {
    id: 7, name: 'Oats', servings: 1, totalCalories: 400, totalProtein: 20, totalCarbs: 60, totalFat: 8, totalPrice: 1,
    ingredients: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
};

const renderPage = (weekStartDay: number, onSave = jest.fn()) => render(
    <ThemeProvider>
        <CreatePresetPage week={buildWeek(weekStartDay, 0, new Date(2026, 11, 13))} dishes={[oats]} isBusy={false} onBack={jest.fn()} onSave={onSave} />
    </ThemeProvider>,
);

describe('CreatePresetPage', () => {
    it('labels the day tabs after the displayed week, so a Sunday week starts with Sunday', () => {
        const { getAllByRole } = renderPage(0);
        const tabs = getAllByRole('tab');
        expect(tabs).toHaveLength(7);
        expect(tabs[0]).toHaveTextContent('common:weekday_sun');
        expect(tabs[1]).toHaveTextContent('common:weekday_mon');
    });

    it('saves the chosen dishes under the given name', () => {
        const onSave = jest.fn();
        const { getAllByText, getByText, getByLabelText } = renderPage(1, onSave);
        fireEvent.changeText(getByLabelText('CreatePresetPage:presetName'), '  Cut week ');
        const firstAdd = getAllByText('CreatePresetPage:addButton')[0];
        if (!firstAdd) throw new Error('no add button');
        fireEvent.press(firstAdd);
        fireEvent.press(getByText('Oats'));
        fireEvent.press(getByText('CreatePresetPage:savePreset'));
        expect(onSave).toHaveBeenCalledWith('Cut week', { '0': { breakfast: [7] } });
    });

    it('adds a snack slot that can be deleted again', () => {
        const { getByText, queryByLabelText, getByLabelText } = renderPage(1);
        expect(queryByLabelText('CreatePresetPage:deleteSnack')).toBeNull();
        fireEvent.press(getByText('CreatePresetPage:addSnack'));
        fireEvent.press(getByLabelText('CreatePresetPage:deleteSnack'));
        expect(queryByLabelText('CreatePresetPage:deleteSnack')).toBeNull();
    });
});
