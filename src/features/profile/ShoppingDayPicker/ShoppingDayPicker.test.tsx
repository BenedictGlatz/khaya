import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import ShoppingDayPicker from './ShoppingDayPicker';

describe('ShoppingDayPicker', () => {
    it('marks the selected day and reports a pick as a Date.getDay() number', () => {
        const onSelect = jest.fn();
        const { getByText, getAllByRole } = render(
            <ThemeProvider><ShoppingDayPicker selected={6} onSelect={onSelect} /></ThemeProvider>,
        );
        const selected = getAllByRole('radio').filter(button => button.props.accessibilityState?.selected);
        expect(selected).toHaveLength(1);
        fireEvent.press(getByText('ShoppingDayPicker:sun'));
        expect(onSelect).toHaveBeenCalledWith(0);
    });
});
