import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import FilterChips from './FilterChips';

describe('FilterChips', () => {
    it('marks the chosen chip and reports a tap on another', () => {
        const onSelect = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <FilterChips chips={[{ key: 'all', label: 'All' }, { key: 'lunch', label: 'Lunch' }]} selected="all" onSelect={onSelect} testIDPrefix="f" />
            </ThemeProvider>,
        );
        expect(getByTestId('f-all').props.accessibilityState).toEqual({ selected: true });
        fireEvent.press(getByTestId('f-lunch'));
        expect(onSelect).toHaveBeenCalledWith('lunch');
    });
});
