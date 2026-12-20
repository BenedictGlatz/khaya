import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import StressCard from './StressCard';

const renderCard = (level: 1 | 2 | 3 | 4 | 5 | null, onChange = jest.fn(), onOpenWeek = jest.fn()) => render(
    <ThemeProvider>
        <StressCard level={level} onChange={onChange} onOpenWeek={onOpenWeek} />
    </ThemeProvider>,
);

describe('StressCard', () => {
    it('rates today, and a tap on the chosen level clears it (#317)', () => {
        const onChange = jest.fn();
        const { getByTestId, rerender } = renderCard(null, onChange);
        expect(getByTestId('stress-note')).toHaveTextContent('StressCard:none');
        fireEvent.press(getByTestId('stress-today-4'));
        expect(onChange).toHaveBeenLastCalledWith(4);

        rerender(<ThemeProvider><StressCard level={4} onChange={onChange} onOpenWeek={jest.fn()} /></ThemeProvider>);
        expect(getByTestId('stress-note')).toHaveTextContent('StressCard:level');
        expect(getByTestId('stress-today-4').props.accessibilityState).toEqual({ checked: true });
        fireEvent.press(getByTestId('stress-today-4'));
        expect(onChange).toHaveBeenLastCalledWith(null);
    });

    it('opens the week', () => {
        const onOpenWeek = jest.fn();
        const { getByTestId } = renderCard(null, jest.fn(), onOpenWeek);
        fireEvent.press(getByTestId('stress-open-week'));
        expect(onOpenWeek).toHaveBeenCalled();
    });
});
