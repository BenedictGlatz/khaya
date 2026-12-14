import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import WeekSwipeArea from './WeekSwipeArea.web';

const mockSetOptions = jest.fn();
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ setOptions: mockSetOptions }),
}));

const renderArea = () => render(
    <WeekSwipeArea onPrevious={jest.fn()} onNext={jest.fn()}>
        <Text>Mo 14</Text>
    </WeekSwipeArea>,
);

describe('WeekSwipeArea on the web', () => {
    beforeEach(() => mockSetOptions.mockClear());

    it('shows the date controls it wraps', () => {
        expect(renderArea().getByText('Mo 14')).toBeTruthy();
    });

    it('pauses the swipe between tabs while a finger is on it', () => {
        // Called directly: the testing library sends no touch to a view whose
        // responder (the week swipe) does not ask for the start of a touch.
        const area = renderArea().getByTestId('week-swipe-area');
        area.props.onTouchStart();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: false });
        area.props.onTouchEnd();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: true });
        area.props.onTouchStart();
        area.props.onTouchCancel();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: true });
    });
});
