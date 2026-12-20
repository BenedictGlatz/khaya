import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import BackButton from './BackButton';

describe('BackButton', () => {
    it('goes back on a tap and is named for a screen reader', () => {
        const onPress = jest.fn();
        const { getByLabelText } = render(<ThemeProvider><BackButton onPress={onPress} testID="back" /></ThemeProvider>);
        fireEvent.press(getByLabelText('common:back'));
        expect(onPress).toHaveBeenCalled();
    });
});
