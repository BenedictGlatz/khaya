import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import BarButton from './BarButton';

describe('BarButton', () => {
    it('says what it does together with its detail, and is pressed', () => {
        const onPress = jest.fn();
        const { getByLabelText, rerender } = render(<ThemeProvider><BarButton icon={<Text>+</Text>} label="Shopping" detail="3 items" onPress={onPress} /></ThemeProvider>);
        fireEvent.press(getByLabelText('Shopping, 3 items'));
        expect(onPress).toHaveBeenCalledTimes(1);
        rerender(<ThemeProvider><BarButton icon={<Text>+</Text>} label="Shopping" onPress={onPress} /></ThemeProvider>);
        expect(getByLabelText('Shopping')).toBeTruthy();
    });
});
