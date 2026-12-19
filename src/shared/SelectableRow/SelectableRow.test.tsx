import React from 'react';
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import SelectableRow from './SelectableRow';
import { ThemeProvider } from '@theme/ThemeContext';

const renderWithTheme = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('SelectableRow', () => {
    it('reports a tap and a long press', () => {
        const onPress = jest.fn();
        const onLongPress = jest.fn();
        const { getByTestId } = renderWithTheme(
            <SelectableRow onPress={onPress} onLongPress={onLongPress} selecting={false} checked={false} label="Oats" testID="row">
                <Text>Oats</Text>
            </SelectableRow>,
        );
        fireEvent.press(getByTestId('row'));
        fireEvent(getByTestId('row'), 'longPress');
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(onLongPress).toHaveBeenCalledTimes(1);
    });

    it('shows the selection box only while choosing', () => {
        const props = { onPress: jest.fn(), onLongPress: jest.fn(), checked: true, label: 'Oats', checkTestID: 'box' };
        const { queryByTestId, rerender } = renderWithTheme(
            <SelectableRow {...props} selecting={false}><Text>Oats</Text></SelectableRow>,
        );
        expect(queryByTestId('box')).toBeNull();
        rerender(<ThemeProvider><SelectableRow {...props} selecting><Text>Oats</Text></SelectableRow></ThemeProvider>);
        expect(queryByTestId('box')).toBeTruthy();
    });
});
