import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import StressWeekSheet from './StressWeekSheet';

// Weeks from Saturday; today is the Tuesday of the second.
const LAST_WEEK = ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'];
const THIS_WEEK = ['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'];
const TODAY = '2026-12-22';
const PASSED = THIS_WEEK.slice(0, 4);

const renderSheet = (levels: Record<string, 1 | 2 | 3 | 4 | 5>, onChange = jest.fn()) => render(
    <ThemeProvider>
        <StressWeekSheet visible weeks={{ previous: LAST_WEEK, current: THIS_WEEK }} today={TODAY} levels={levels} onChange={onChange} onClose={jest.fn()} />
    </ThemeProvider>,
);

describe('StressWeekSheet', () => {
    it('lists this week from its first day up to today (#395)', () => {
        const { getAllByTestId } = renderSheet({});
        expect(getAllByTestId(/^stress-day-\d{4}-\d\d-\d\d$/).map(row => row.props.testID)).toEqual(PASSED.map(day => `stress-day-${day}`));
    });

    it('rates the whole week at once, or one day (#317)', () => {
        const onChange = jest.fn();
        const { getByTestId } = renderSheet({}, onChange);
        fireEvent.press(getByTestId('stress-all-5'));
        expect(onChange).toHaveBeenLastCalledWith(PASSED, 5);
        fireEvent.press(getByTestId('stress-day-2026-12-20-2'));
        expect(onChange).toHaveBeenLastCalledWith(['2026-12-20'], 2);
    });

    it('rates the week before afterwards', () => {
        const onChange = jest.fn();
        const { getByTestId } = renderSheet({}, onChange);
        fireEvent.press(getByTestId('stress-week-previous'));
        fireEvent.press(getByTestId('stress-all-4'));
        expect(onChange).toHaveBeenLastCalledWith(LAST_WEEK, 4);
    });

    it('counts a day that was not rated as 3', () => {
        const { getByTestId } = renderSheet({ '2026-12-20': 5 });
        expect(getByTestId('stress-day-2026-12-19-3').props.accessibilityState).toEqual({ checked: true });
        expect(getByTestId('stress-day-2026-12-20-3').props.accessibilityState).toEqual({ checked: false });
        expect(renderSheet({}).getByTestId('stress-all-3').props.accessibilityState).toEqual({ checked: true });
    });

    it('shows the week\'s level only while every day has it', () => {
        const allFour = Object.fromEntries(PASSED.map(day => [day, 4 as const]));
        expect(renderSheet(allFour).getByTestId('stress-all-4').props.accessibilityState).toEqual({ checked: true });
        const { getByTestId } = renderSheet({ ...allFour, '2026-12-20': 2 });
        expect(getByTestId('stress-all-4').props.accessibilityState).toEqual({ checked: false });
    });
});
