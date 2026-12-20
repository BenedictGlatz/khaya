import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import StressWeekSheet from './StressWeekSheet';

const DAYS = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'];

const renderSheet = (levels: Record<string, 1 | 2 | 3 | 4 | 5>, onChange = jest.fn()) => render(
    <ThemeProvider>
        <StressWeekSheet visible days={DAYS} levels={levels} onChange={onChange} onClose={jest.fn()} />
    </ThemeProvider>,
);

describe('StressWeekSheet', () => {
    it('rates the whole week at once, or one day (#317)', () => {
        const onChange = jest.fn();
        const { getByTestId } = renderSheet({}, onChange);
        fireEvent.press(getByTestId('stress-all-5'));
        expect(onChange).toHaveBeenLastCalledWith(DAYS, 5);
        fireEvent.press(getByTestId('stress-day-2026-12-16-2'));
        expect(onChange).toHaveBeenLastCalledWith(['2026-12-16'], 2);
    });

    it('shows the week\'s level only while every day has it', () => {
        const allFour = Object.fromEntries(DAYS.map(day => [day, 4 as const]));
        expect(renderSheet(allFour).getByTestId('stress-all-4').props.accessibilityState).toEqual({ checked: true });
        const { getByTestId } = renderSheet({ ...allFour, '2026-12-20': 2 });
        expect(getByTestId('stress-all-4').props.accessibilityState).toEqual({ checked: false });
    });
});
