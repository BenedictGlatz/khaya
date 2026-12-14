import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SelectionBar from './SelectionBar';

describe('SelectionBar', () => {
    it('shows the count and hands on its three buttons', () => {
        const onCancel = jest.fn();
        const onToggleAll = jest.fn();
        const onDelete = jest.fn();
        const { getByTestId, getByText } = render(
            <ThemeProvider>
                <SelectionBar count={2} allState="some" onCancel={onCancel} onToggleAll={onToggleAll} onDelete={onDelete} testIDPrefix="list" />
            </ThemeProvider>,
        );
        expect(getByText('SelectionBar:selected')).toBeTruthy();
        fireEvent.press(getByTestId('list-cancel'));
        fireEvent.press(getByTestId('list-all'));
        fireEvent.press(getByTestId('list-delete'));
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(onToggleAll).toHaveBeenCalledTimes(1);
        expect(onDelete).toHaveBeenCalledTimes(1);
    });

    it('draws "All" as a tri-state box like the rows\' boxes', () => {
        const draw = (allState: 'none' | 'some' | 'all', count: number) => render(
            <ThemeProvider>
                <SelectionBar count={count} allState={allState} onCancel={jest.fn()} onToggleAll={jest.fn()} onDelete={jest.fn()} testIDPrefix="list" />
            </ThemeProvider>,
        );
        expect(draw('none', 0).getByTestId('list-all-box').props.accessibilityState).toEqual({ checked: false });
        expect(draw('some', 1).getByTestId('list-all-box').props.accessibilityState).toEqual({ checked: 'mixed' });
        expect(draw('all', 3).getByTestId('list-all-box').props.accessibilityState).toEqual({ checked: true });
    });

    it('disables Delete while nothing is chosen', () => {
        const onDelete = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <SelectionBar count={0} allState="none" onCancel={jest.fn()} onToggleAll={jest.fn()} onDelete={onDelete} testIDPrefix="list" />
            </ThemeProvider>,
        );
        fireEvent.press(getByTestId('list-delete'));
        expect(onDelete).not.toHaveBeenCalled();
    });
});
