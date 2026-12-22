import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import StressDots from './index';

describe('StressDots (#432)', () => {
    it('sets a level with one tap, and clears it with another', () => {
        const onChange = jest.fn();
        const { getByTestId } = render(<ThemeProvider><StressDots level={3} onChange={onChange} /></ThemeProvider>);
        expect(getByTestId('stress-dot-3').props.accessibilityState).toEqual(expect.objectContaining({ checked: true }));
        fireEvent.press(getByTestId('stress-dot-5'));
        expect(onChange).toHaveBeenLastCalledWith(5);
        fireEvent.press(getByTestId('stress-dot-3'));
        expect(onChange).toHaveBeenLastCalledWith(null);
    });
});
