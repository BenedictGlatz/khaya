import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SheetEntry from './SheetEntry';

describe('SheetEntry', () => {
    it('shows its title, line and icon, and answers a tap', () => {
        const onPress = jest.fn();
        const { getByText, getByTestId } = render(
            <ThemeProvider><SheetEntry title="Whole week" subtitle="19.12. – 25.12." icon={<Text>+</Text>} onPress={onPress} testID="entry" /></ThemeProvider>,
        );
        expect(getByText('Whole week')).toBeTruthy();
        expect(getByText('19.12. – 25.12.')).toBeTruthy();
        expect(getByText('+')).toBeTruthy();
        fireEvent.press(getByTestId('entry'));
        expect(onPress).toHaveBeenCalled();
    });
});
