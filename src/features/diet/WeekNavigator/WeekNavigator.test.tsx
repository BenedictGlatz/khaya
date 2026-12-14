import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import WeekNavigator from './WeekNavigator';

const renderBar = (handlers: { onPrevious?: jest.Mock; onNext?: jest.Mock } = {}) => render(
    <ThemeProvider>
        <WeekNavigator
            title="December 2026"
            isAwayFromToday={false}
            onPrevious={handlers.onPrevious ?? jest.fn()}
            onNext={handlers.onNext ?? jest.fn()}
            onToday={jest.fn()}
            onOpenCalendar={jest.fn()}
        />
    </ThemeProvider>,
);

describe('WeekNavigator', () => {
    it('turns the week with its arrows, and hints at today only away from it', () => {
        const onPrevious = jest.fn();
        const onNext = jest.fn();
        const { getByLabelText, queryByTestId } = renderBar({ onPrevious, onNext });
        fireEvent.press(getByLabelText('WeekNavigator:previousWeek'));
        fireEvent.press(getByLabelText('WeekNavigator:nextWeek'));
        expect(onPrevious).toHaveBeenCalledTimes(1);
        expect(onNext).toHaveBeenCalledTimes(1);
        expect(queryByTestId('week-today-hint')).toBeNull();
    });
});
