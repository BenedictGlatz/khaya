import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import EatenCheckbox from './EatenCheckbox';

const renderBox = (state: 'empty' | 'none' | 'some' | 'all', onToggle = jest.fn()) =>
    render(
        <ThemeProvider>
            <EatenCheckbox state={state} label="Tick the day" onToggle={onToggle} testID="box" />
        </ThemeProvider>,
    );

describe('EatenCheckbox', () => {
    it('tells a screen reader whether none, some or all meals are ticked', () => {
        renderBox('none');
        expect(screen.getByTestId('box').props.accessibilityState).toEqual({ checked: false });
        screen.unmount();
        renderBox('some');
        expect(screen.getByTestId('box').props.accessibilityState).toEqual({ checked: 'mixed' });
        screen.unmount();
        renderBox('all');
        expect(screen.getByTestId('box').props.accessibilityState).toEqual({ checked: true });
    });

    it('calls back when tapped', () => {
        const onToggle = jest.fn();
        renderBox('some', onToggle);
        fireEvent.press(screen.getByLabelText('Tick the day'));
        expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it('draws nothing without meals', () => {
        renderBox('empty');
        expect(screen.queryByTestId('box')).toBeNull();
    });
});
