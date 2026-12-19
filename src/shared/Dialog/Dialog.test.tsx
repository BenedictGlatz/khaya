import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import Dialog from './Dialog';
import { ThemeProvider } from '@theme/ThemeContext';

describe('Dialog', () => {
    it('shows its title and content', () => {
        const { getByText } = render(
            <ThemeProvider><Dialog visible onClose={jest.fn()} title="Weight"><Text>content</Text></Dialog></ThemeProvider>,
        );
        expect(getByText('Weight')).toBeTruthy();
        expect(getByText('content')).toBeTruthy();
    });

    it('closes on a tap beside it, unless that is switched off', () => {
        const onClose = jest.fn();
        const { getByTestId, rerender } = render(
            <ThemeProvider><Dialog visible onClose={onClose} testID="dialog"><Text>content</Text></Dialog></ThemeProvider>,
        );
        fireEvent.press(getByTestId('dialog-backdrop'));
        expect(onClose).toHaveBeenCalledTimes(1);

        rerender(
            <ThemeProvider>
                <Dialog visible onClose={onClose} testID="dialog" dismissOnBackdrop={false}><Text>content</Text></Dialog>
            </ThemeProvider>,
        );
        fireEvent.press(getByTestId('dialog-backdrop'));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('does not close on a tap on the card', () => {
        const onClose = jest.fn();
        const { getByText } = render(
            <ThemeProvider><Dialog visible onClose={onClose}><Text>content</Text></Dialog></ThemeProvider>,
        );
        fireEvent.press(getByText('content'));
        expect(onClose).not.toHaveBeenCalled();
    });
});
