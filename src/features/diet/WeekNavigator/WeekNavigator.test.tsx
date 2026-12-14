import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import WeekNavigator from './WeekNavigator';

const mockSetOptions = jest.fn();
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ setOptions: mockSetOptions }),
}));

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
    beforeEach(() => mockSetOptions.mockClear());

    it('turns the week with its arrows', () => {
        const onPrevious = jest.fn();
        const onNext = jest.fn();
        const { getByLabelText } = renderBar({ onPrevious, onNext });
        fireEvent.press(getByLabelText('WeekNavigator:previousWeek'));
        fireEvent.press(getByLabelText('WeekNavigator:nextWeek'));
        expect(onPrevious).toHaveBeenCalledTimes(1);
        expect(onNext).toHaveBeenCalledTimes(1);
    });

    it('pauses the swipe between tabs while a finger is on the bar', () => {
        // Called directly: the testing library sends no touch to a view whose
        // responder (the week swipe) does not ask for the start of a touch.
        const bar = renderBar().getByTestId('week-navigator');
        bar.props.onTouchStart();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: false });
        bar.props.onTouchEnd();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: true });
        bar.props.onTouchStart();
        bar.props.onTouchCancel();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: true });
    });
});
