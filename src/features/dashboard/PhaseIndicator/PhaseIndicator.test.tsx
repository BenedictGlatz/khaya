import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { addDays } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import type { GoalPhase } from '@core/calculations';
import { CHAMELEON_ON_BRANCH } from '@shared/Chameleon';
import PhaseIndicator from './PhaseIndicator';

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
    it('asks before ending a running phase early, showing the targets before and after', () => {
        const { onPhaseChange, choose, screen } = renderIndicator(addDays(new Date(), 20));
        choose('cut');

        expect(onPhaseChange).not.toHaveBeenCalled();
        expect(screen.getByText('PhaseIndicator:switchTitle')).toBeTruthy();
        // 2900.4 kcal before, 2100.6 after, rounded.
        expect(screen.getByTestId('phase-switch-calories')).toHaveTextContent(/2,?900.*PhaseIndicator:kcal/);
        // Confirming switches.
        fireEvent.press(screen.getByTestId('phase-switch-confirm'));
        expect(onPhaseChange).toHaveBeenCalledWith('cut');
    });

    it('still asks on the end day itself, and cancelling keeps the phase', () => {
        const { onPhaseChange, choose, screen } = renderIndicator(new Date());
        choose('maintenance');
        expect(screen.getByText('PhaseIndicator:switchTitle')).toBeTruthy();
        fireEvent.press(screen.getByText('common:cancel'));
        expect(onPhaseChange).not.toHaveBeenCalled();
        expect(screen.queryByText('PhaseIndicator:switchTitle')).toBeNull();
    });

    it('switches without asking once the end date has passed', () => {
        const { onPhaseChange, choose, screen } = renderIndicator(addDays(new Date(), -1));
        choose('cut');
        expect(screen.queryByText('PhaseIndicator:switchTitle')).toBeNull();
        expect(onPhaseChange).toHaveBeenCalledWith('cut');
    });

    it('does nothing when the current phase is chosen again', () => {
        const { onPhaseChange, choose, screen } = renderIndicator(addDays(new Date(), 20));
        choose('bulk');
        expect(screen.queryByText('PhaseIndicator:switchTitle')).toBeNull();
        expect(onPhaseChange).not.toHaveBeenCalled();
    });

    it('lists each phase with its daily target, and opens the dates from the sheet', () => {
        const { screen } = renderIndicator(addDays(new Date(), 20));
        fireEvent.press(screen.getByTestId('phase-selector'));
        expect(screen.getAllByText('PhasePickerModal:withCalories')).toHaveLength(3);
        fireEvent.press(screen.getByTestId('phase-sheet-end'));
        expect(screen.getByText('PhaseIndicator:selectEndDate')).toBeTruthy();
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

    it('shows the chameleon of the phase watching, and happy once the goal is reached', () => {
        const drawn = (end: Date): string[] => {
            const { screen } = renderIndicator(end);
            fireEvent(screen.getByLabelText('PhaseIndicator:progress'), 'layout', { nativeEvent: { layout: { width: 311, height: 100, x: 0, y: 0 } } });
            return screen.getAllByTestId('Path', { includeHiddenElements: true }).map((path) => path.props.d);
        };
        const running = drawn(addDays(new Date(), 20));
        expect(running).toContain(CHAMELEON_ON_BRANCH.bulk.body[0]?.d);
        // The eye's white is the same in both; the pupil and the closed, happy eye differ.
        const pupil = CHAMELEON_ON_BRANCH.bulk.watching.at(-1)?.d;
        const happyEye = CHAMELEON_ON_BRANCH.bulk.happy.at(-1)?.d;
        expect(running).toContain(pupil);
        expect(running).not.toContain(happyEye);
        const done = drawn(addDays(new Date(), -1));
        expect(done).toContain(happyEye);
        expect(done).not.toContain(pupil);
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
