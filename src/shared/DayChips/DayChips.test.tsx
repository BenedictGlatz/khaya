import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import DayChips from './DayChips';

const days = [
    { value: 1, label: 'Mo', testID: 'day-1' },
    { value: 2, label: 'Tu', testID: 'day-2', marked: true },
];

describe('DayChips', () => {
    it('marks the chosen chip and hands a tapped one on', () => {
        const onSelect = jest.fn();
        const { getAllByRole, getByTestId } = render(
            <ThemeProvider><DayChips days={days} selected={2} onSelect={onSelect} /></ThemeProvider>,
        );
        const chips = getAllByRole('radio');
        expect(chips[0]?.props.accessibilityState).toEqual({ selected: false });
        expect(chips[1]?.props.accessibilityState).toEqual({ selected: true });
        fireEvent.press(getByTestId('day-1'));
        expect(onSelect).toHaveBeenCalledWith(1);
    });

    it('acts as tabs when asked', () => {
        const { getAllByRole } = render(
            <ThemeProvider><DayChips days={days} selected={1} onSelect={jest.fn()} role="tab" /></ThemeProvider>,
        );
        expect(getAllByRole('tab')).toHaveLength(2);
    });
});
