import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import Stepper from './Stepper';

describe('Stepper', () => {
    it('shows the value with its unit and steps both ways', () => {
        const onDecrease = jest.fn();
        const onIncrease = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <Stepper value="+10" unit="%" onDecrease={onDecrease} onIncrease={onIncrease} decreaseLabel="Less" increaseLabel="More" testID="bulk" />
            </ThemeProvider>,
        );
        expect(getByTestId('bulk')).toHaveTextContent('+10 %');
        fireEvent.press(getByTestId('bulk-less'));
        fireEvent.press(getByTestId('bulk-more'));
        expect(onDecrease).toHaveBeenCalledTimes(1);
        expect(onIncrease).toHaveBeenCalledTimes(1);
    });

    it('does not step past a limit', () => {
        const onIncrease = jest.fn();
        const { getByTestId } = render(
            <ThemeProvider>
                <Stepper value="24" onDecrease={jest.fn()} onIncrease={onIncrease} decreaseLabel="Less" increaseLabel="More" canIncrease={false} testID="hours" />
            </ThemeProvider>,
        );
        fireEvent.press(getByTestId('hours-more'));
        expect(onIncrease).not.toHaveBeenCalled();
    });
});
