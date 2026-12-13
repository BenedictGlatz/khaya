import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import MonthCalendar from './MonthCalendar';
import type { MonthCalendarProps } from './MonthCalendar';
import { ThemeProvider } from '@theme/ThemeContext';

// The react-i18next mock returns the key itself, so month labels render as
// 'common:monthLong_<key>' rather than a translated name.
const renderCalendar = (props: Partial<MonthCalendarProps> = {}) => render(
    <ThemeProvider>
        <MonthCalendar
            initialMonth={1}
            initialYear={2025}
            weekStartDay={1}
            selectedDate="2025-02-14"
            todayDate="2025-02-10"
            onSelectDate={() => {}}
            {...props}
        />
    </ThemeProvider>,
);

describe('MonthCalendar', () => {
    it('renders every day of the given month and no more', () => {
        // February 2025 has 28 days.
        const { getByText, queryByText } = renderCalendar();
        expect(getByText('1')).toBeTruthy();
        expect(getByText('28')).toBeTruthy();
        expect(queryByText('29')).toBeNull();
    });

    it('renders a leap February with 29 days', () => {
        const { getByText } = renderCalendar({ initialYear: 2024 });
        expect(getByText('29')).toBeTruthy();
    });

    it('shows the month and year in the header', () => {
        const { getByText } = renderCalendar();
        expect(getByText('common:monthLong_feb 2025')).toBeTruthy();
    });

    it('reports the tapped day as a YYYY-MM-DD string', () => {
        const onSelectDate = jest.fn();
        const { getByText } = renderCalendar({ onSelectDate });
        fireEvent.press(getByText('7'));
        expect(onSelectDate).toHaveBeenCalledWith('2025-02-07');
    });

    it('pads single-digit months and days', () => {
        const onSelectDate = jest.fn();
        const { getByText } = renderCalendar({ initialMonth: 0, onSelectDate });
        fireEvent.press(getByText('3'));
        expect(onSelectDate).toHaveBeenCalledWith('2025-01-03');
    });

    it('steps back across a year boundary', () => {
        const { getByText, getByLabelText } = renderCalendar({ initialMonth: 0 });
        expect(getByText('common:monthLong_jan 2025')).toBeTruthy();
        fireEvent.press(getByLabelText('MonthCalendar:previousMonth'));
        expect(getByText('common:monthLong_dec 2024')).toBeTruthy();
    });

    it('renders seven weekday labels starting at the configured day', () => {
        const { getAllByText } = renderCalendar({ weekStartDay: 0 });
        // weekStartDay 0 means Sunday first.
        const labels = getAllByText(/^common:weekday_/);
        expect(labels).toHaveLength(7);
        expect(labels[0]?.props.children).toBe('common:weekday_sun');
    });

    it('steps forward across a year boundary', () => {
        const { getByText, getByLabelText } = renderCalendar({ initialMonth: 11, initialYear: 2025 });
        fireEvent.press(getByLabelText('MonthCalendar:nextMonth'));
        expect(getByText('common:monthLong_jan 2026')).toBeTruthy();
    });
});
