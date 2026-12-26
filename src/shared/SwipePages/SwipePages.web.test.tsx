import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';
import SwipePages from './SwipePages.web';

const mockSetOptions = jest.fn();
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ setOptions: mockSetOptions }),
}));

const renderArea = () => render(
    <SwipePages testID="swipe-area" onPrevious={jest.fn()} onNext={jest.fn()} pageKey="2026-12-14" renderPage={step => <Text>{`page ${step}`}</Text>} />,
);

describe('SwipePages on the web', () => {
    beforeEach(() => mockSetOptions.mockClear());

    it('shows the page it is given', () => {
        expect(renderArea().getByText('page 0')).toBeTruthy();
    });

    it('pauses the swipe between tabs while a finger is on it', () => {
        // Called directly: the testing library sends no touch to a view whose
        // responder (the page swipe) does not ask for the start of a touch.
        const area = renderArea().getByTestId('swipe-area');
        area.props.onTouchStart();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: false });
        area.props.onTouchEnd();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: true });
        area.props.onTouchStart();
        area.props.onTouchCancel();
        expect(mockSetOptions).toHaveBeenLastCalledWith({ swipeEnabled: true });
    });
});
