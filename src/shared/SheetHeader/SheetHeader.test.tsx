import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import SheetHeader from './SheetHeader';
import { ThemeProvider } from '@theme/ThemeContext';

describe('SheetHeader', () => {
    it('shows the title and closes on the cross', () => {
        const onClose = jest.fn();
        const { getByText, getByTestId } = render(
            <ThemeProvider><SheetHeader title="Add ingredient" onClose={onClose} closeTestID="close" /></ThemeProvider>,
        );
        expect(getByText('Add ingredient')).toBeTruthy();
        fireEvent.press(getByTestId('close'));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('names the close button for screen readers', () => {
        const { getByLabelText } = render(
            <ThemeProvider><SheetHeader title="Dishes" onClose={jest.fn()} /></ThemeProvider>,
        );
        expect(getByLabelText('common:close')).toBeTruthy();
    });
});
