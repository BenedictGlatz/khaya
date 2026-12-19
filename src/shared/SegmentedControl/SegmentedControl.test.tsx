import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import SegmentedControl from './SegmentedControl';

describe('SegmentedControl', () => {
    it('marks the chosen option and reports a new choice', () => {
        const onSelect = jest.fn();
        const { getByRole } = render(
            <ThemeProvider>
                <SegmentedControl
                    options={[{ value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }]}
                    selected="month"
                    onSelect={onSelect}
                />
            </ThemeProvider>,
        );
        expect(getByRole('tab', { name: 'Month' }).props.accessibilityState).toEqual({ selected: true });
        fireEvent.press(getByRole('tab', { name: 'Year' }));
        expect(onSelect).toHaveBeenCalledWith('year');
    });
});
