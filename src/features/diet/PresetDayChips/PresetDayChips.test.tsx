import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { buildWeek } from '@features/diet/plannerWeek';
import PresetDayChips from './PresetDayChips';

const week = buildWeek(6, 0, new Date(2026, 11, 13));

describe('PresetDayChips', () => {
    it('starts with the week own first day and marks the chosen one', () => {
        const { getAllByRole } = render(
            <ThemeProvider>
                <PresetDayChips week={week} selected={1} daysWithDishes={new Set()} onSelect={jest.fn()} />
            </ThemeProvider>,
        );
        const chips = getAllByRole('tab');
        expect(chips[0]).toHaveTextContent('common:weekday_sat');
        expect(chips[1]?.props.accessibilityState).toEqual({ selected: true });
        expect(chips[0]?.props.accessibilityState).toEqual({ selected: false });
    });

    it('hands the tapped day position on', () => {
        const onSelect = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <PresetDayChips week={week} selected={0} daysWithDishes={new Set([3])} onSelect={onSelect} />
            </ThemeProvider>,
        );
        fireEvent.press(getByTestId('preset-day-3'));
        expect(onSelect).toHaveBeenCalledWith(3);
    });
});
