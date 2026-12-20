import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import BottomSheet from './BottomSheet';

describe('BottomSheet', () => {
    it('shows its content and closes on a tap above it', () => {
        const onClose = jest.fn();
        const { getByText, getByTestId } = render(
            <ThemeProvider><BottomSheet visible onClose={onClose} testID="sheet"><Text>Inside</Text></BottomSheet></ThemeProvider>,
        );
        expect(getByText('Inside')).toBeTruthy();
        fireEvent.press(getByTestId('sheet-backdrop'));
        expect(onClose).toHaveBeenCalled();
    });
});
