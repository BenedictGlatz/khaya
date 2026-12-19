import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import CheckCircle from './CheckCircle';

describe('CheckCircle', () => {
    it('is a checkbox that reports a tap', () => {
        const onToggle = jest.fn();
        const { getByRole } = render(<ThemeProvider><CheckCircle checked={false} onToggle={onToggle} label="Eaten" /></ThemeProvider>);
        fireEvent.press(getByRole('checkbox', { name: 'Eaten' }));
        expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it('says whether it is ticked, partly or not', () => {
        for (const [checked, state] of [[true, true], ['mixed', 'mixed'], [false, false]] as const) {
            const { getByRole, unmount } = render(
                <ThemeProvider><CheckCircle checked={checked} onToggle={jest.fn()} label="Day" size="small" /></ThemeProvider>,
            );
            expect(getByRole('checkbox').props.accessibilityState).toEqual({ checked: state });
            unmount();
        }
    });

    it('only shows the state when it cannot be tapped itself', () => {
        const { queryByRole, getByTestId } = render(<ThemeProvider><CheckCircle checked testID="circle" /></ThemeProvider>);
        expect(queryByRole('checkbox')).toBeNull();
        expect(getByTestId('circle')).toBeTruthy();
    });
});
