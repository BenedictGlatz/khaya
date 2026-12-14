import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SelectionBar from './SelectionBar';

describe('SelectionBar', () => {
    it('shows the count and hands on its three buttons', () => {
        const onCancel = jest.fn();
        const onSelectAll = jest.fn();
        const onDelete = jest.fn();
        const { getByTestId, getByText } = render(
            <ThemeProvider>
                <SelectionBar count={2} onCancel={onCancel} onSelectAll={onSelectAll} onDelete={onDelete} testIDPrefix="list" />
            </ThemeProvider>,
        );
        expect(getByText('SelectionBar:selected')).toBeTruthy();
        fireEvent.press(getByTestId('list-cancel'));
        fireEvent.press(getByTestId('list-all'));
        fireEvent.press(getByTestId('list-delete'));
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(onSelectAll).toHaveBeenCalledTimes(1);
        expect(onDelete).toHaveBeenCalledTimes(1);
    });
});
