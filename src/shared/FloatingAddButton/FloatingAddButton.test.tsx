import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import FloatingAddButton from './FloatingAddButton';

describe('FloatingAddButton', () => {
    it('is a labelled button', () => {
        const onPress = jest.fn();
        const { getByRole } = render(<ThemeProvider><FloatingAddButton onPress={onPress} accessibilityLabel="Add dish" /></ThemeProvider>);
        fireEvent.press(getByRole('button', { name: 'Add dish' }));
        expect(onPress).toHaveBeenCalledTimes(1);
    });
});
