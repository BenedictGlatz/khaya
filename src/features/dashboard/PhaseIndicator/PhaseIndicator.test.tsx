import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { confirmAlert } from '@core/utils/confirmAlert';
import { addDays } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import type { GoalPhase } from '@core/calculations';
import PhaseIndicator from './PhaseIndicator';

jest.mock('@core/utils/confirmAlert', () => ({
    confirmAlert: jest.fn(),
}));

const CALORIES: Record<GoalPhase, number> = { bulk: 2900.4, cut: 2100.6, maintenance: 2500 };

const renderIndicator = (end: Date, start = addDays(new Date(), -30)) => {
    const onPhaseChange = jest.fn();
    const screen = render(
        <ThemeProvider>
            <PhaseIndicator
                phase="bulk"
                range={{ start, end }}
                onPhaseChange={onPhaseChange}
                caloriesFor={phase => CALORIES[phase]}
                onStartDateChange={jest.fn()}
                onEndDateChange={jest.fn()}
            />
        </ThemeProvider>,
    );
    const choose = (phase: GoalPhase): void => {
        fireEvent.press(screen.getByTestId('phase-selector'));
        fireEvent.press(screen.getByTestId(`phase-option-${phase}`));
    };
    return { onPhaseChange, choose, screen };
};

describe('PhaseIndicator', () => {
    beforeEach(() => {
        jest.mocked(confirmAlert).mockClear();
    });

    it('asks before ending a running phase early, naming the targets before and after', () => {
        const { onPhaseChange, choose } = renderIndicator(addDays(new Date(), 20));
        choose('cut');

        expect(onPhaseChange).not.toHaveBeenCalled();
        expect(confirmAlert).toHaveBeenCalledWith(
            'PhaseIndicator:switchTitle', 'PhaseIndicator:switchMessage', expect.any(Function), 'PhaseIndicator:switchConfirm', { danger: false, icon: 'phase' },
        );
        // Confirming switches.
        const confirm = jest.mocked(confirmAlert).mock.calls[0]?.[2];
        confirm?.();
        expect(onPhaseChange).toHaveBeenCalledWith('cut');
    });

    it('still asks on the end day itself', () => {
        const { onPhaseChange, choose } = renderIndicator(new Date());
        choose('maintenance');
        expect(confirmAlert).toHaveBeenCalledTimes(1);
        expect(onPhaseChange).not.toHaveBeenCalled();
    });

    it('switches without asking once the end date has passed', () => {
        const { onPhaseChange, choose } = renderIndicator(addDays(new Date(), -1));
        choose('cut');
        expect(confirmAlert).not.toHaveBeenCalled();
        expect(onPhaseChange).toHaveBeenCalledWith('cut');
    });

    it('does nothing when the current phase is chosen again', () => {
        const { onPhaseChange, choose } = renderIndicator(addDays(new Date(), 20));
        choose('bulk');
        expect(confirmAlert).not.toHaveBeenCalled();
        expect(onPhaseChange).not.toHaveBeenCalled();
    });

    it('names which day of the phase today is', () => {
        // Started 30 days ago and ending in 9 days: day 31 of 40.
        const { screen } = renderIndicator(addDays(new Date(), 9));
        expect(screen.getByTestId('phase-day')).toHaveTextContent('PhaseIndicator:dayOf');
        expect(screen.getByLabelText('PhaseIndicator:progress')).toBeTruthy();
    });

    it('says the phase is done on its end day', () => {
        const { screen } = renderIndicator(new Date());
        expect(screen.getByTestId('phase-day')).toHaveTextContent('PhaseIndicator:done');
    });

    it('says when a phase that has not begun starts', () => {
        const { screen } = renderIndicator(addDays(new Date(), 40), addDays(new Date(), 3));
        expect(screen.getByTestId('phase-day')).toHaveTextContent('PhaseIndicator:startsOn');
    });

    it('cheers on the first day', () => {
        const { screen } = renderIndicator(addDays(new Date(), 40), new Date());
        expect(screen.getByText('PhaseIndicator:letsGo')).toBeTruthy();
    });

    it('draws the branch with the chameleon once it knows its width', () => {
        const { screen } = renderIndicator(addDays(new Date(), 20));
        const branch = screen.getByLabelText('PhaseIndicator:progress');
        expect(() => fireEvent(branch, 'layout', { nativeEvent: { layout: { width: 311, height: 100, x: 0, y: 0 } } })).not.toThrow();
    });

    it('opens the phase picker from the section link too', () => {
        const { screen } = renderIndicator(addDays(new Date(), 20));
        fireEvent.press(screen.getByTestId('phase-change'));
        expect(screen.getByTestId('phase-option-cut')).toBeTruthy();
    });

    it('opens a date picker from each date', () => {
        const { screen } = renderIndicator(addDays(new Date(), 20));
        fireEvent.press(screen.getByTestId('phase-start-date'));
        expect(screen.getByText('PhaseIndicator:selectStartDate')).toBeTruthy();
    });
});
