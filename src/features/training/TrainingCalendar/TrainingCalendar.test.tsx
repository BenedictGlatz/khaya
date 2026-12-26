import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { calendarDay, weekDates, withPlanVersion } from '@core/training';
import type { TrainingSplit, Workout } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import { DayUnits, MonthCard, WeekCard } from '.';

const TODAY = '2026-12-22';
const split: TrainingSplit = {
    id: 's', name: '', createdAt: '', days: [
        { id: 'box', name: 'Boxing', exercises: [], weekdays: [2] },
        { id: 'stretch', name: 'Stretching', exercises: [], weekdays: [2] },
    ],
};
const workout: Workout = { id: 'w', date: '2026-12-08', startedAt: '', endedAt: 'then', dayId: 'box', dayName: 'Boxing', exercises: [] };
const history = withPlanVersion([], split, '2026-12-01');
const dayOf = (date: string) => calendarDay(date, TODAY, history, [workout]);

describe('the training calendar', () => {
    it('shows the week and opens the calendar', () => {
        const onPress = jest.fn();
        render(<ThemeProvider><WeekCard days={weekDates(TODAY, 6).map(dayOf)} onPress={onPress} /></ThemeProvider>);
        expect(screen.getByText('19')).toBeTruthy();
        fireEvent.press(screen.getByTestId('training-week'));
        expect(onPress).toHaveBeenCalled();
    });

    it('shows a month, a tap chooses a day, and there is no way on after this month', () => {
        const onSelect = jest.fn();
        render(<ThemeProvider><MonthCard month={TODAY} weekStartDay={6} today={TODAY} dayOf={dayOf} selected={null} onSelect={onSelect} onPrevious={jest.fn()} /></ThemeProvider>);
        fireEvent.press(screen.getByTestId('calendar-2026-12-08'));
        expect(onSelect).toHaveBeenCalledWith('2026-12-08');
        expect(screen.getByTestId('calendar-next').props.accessibilityState).toMatchObject({ disabled: true });
    });

    it('opens what was done and logs what was missed', () => {
        const [onOpen, onLog] = [jest.fn(), jest.fn()];
        render(<ThemeProvider><DayUnits day={dayOf('2026-12-08')} summaryOf={() => '3 rounds'} onOpen={onOpen} onLog={onLog} canLog={() => true} /></ThemeProvider>);
        fireEvent.press(screen.getByTestId('calendar-unit-0'));
        expect(onOpen).toHaveBeenCalledWith(workout);
        fireEvent.press(screen.getByTestId('calendar-log-1'));
        expect(onLog).toHaveBeenCalledWith('stretch');
    });
});
