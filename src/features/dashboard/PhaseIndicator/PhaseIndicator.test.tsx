import React from 'react';
import { View } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { addDays } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import type { GoalPhase } from '@core/calculations';
import { CHAMELEON_ON_BRANCH } from '@shared/Chameleon';
import { LickHost } from '@features/dashboard/ChameleonLick';
import { HEART_PATH } from './chameleonPet';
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
            <LickHost />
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

    describe('stroked and blinking', () => {
        beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        const { watching, happy, blinking } = CHAMELEON_ON_BRANCH.bulk;
        const pupil = watching.at(-1)?.d;
        const happyEye = happy.at(-1)?.d;
        const closedEye = blinking.at(-1)?.d;

        const drawBranch = (end: Date) => {
            const { screen } = renderIndicator(end);
            fireEvent(screen.getByLabelText('PhaseIndicator:progress'), 'layout', { nativeEvent: { layout: { width: 311, height: 100, x: 0, y: 0 } } });
            const paths = (): string[] => screen.getAllByTestId('Path', { includeHiddenElements: true }).map((path) => path.props.d);
            const chameleon = screen.getByTestId('phase-chameleon', { includeHiddenElements: true });
            const wait = (ms: number): void => act(() => { jest.advanceTimersByTime(ms); });
            return { paths, chameleon, wait, screen };
        };

        it('closes its eyes happily under the finger, with a heart, and looks round again afterwards', () => {
            const { paths, chameleon, wait } = drawBranch(addDays(new Date(), 20));
            fireEvent(chameleon, 'pressIn');
            wait(500);
            expect(paths()).toContain(happyEye);
            expect(paths()).toContain(HEART_PATH);

            fireEvent(chameleon, 'pressOut');
            wait(5000);
            expect(paths()).not.toContain(happyEye);
            expect(paths()).not.toContain(HEART_PATH);
        });

        it('licks the screen after eight strokes at the latest', () => {
            // The test renderer has no layout, so the views are told their place.
            const measure = jest.spyOn(View.prototype as unknown as { measureInWindow: (found: (...box: number[]) => void) => void }, 'measureInWindow')
                .mockImplementation((found) => found(0, 0, 390, 844));
            const { chameleon, wait, screen } = drawBranch(addDays(new Date(), 20));
            const layer = () => screen.queryByTestId('lick-layer', { includeHiddenElements: true });
            for (let stroke = 0; stroke < 8; stroke += 1) {
                expect(layer()).toBeNull();
                fireEvent(chameleon, 'pressIn');
                wait(100);
                fireEvent(chameleon, 'pressOut');
                wait(100);
            }
            wait(1500);
            expect(layer()).toBeTruthy();
            screen.unmount();
            measure.mockRestore();
        });

        it('blinks after a while', () => {
            const { paths, wait } = drawBranch(addDays(new Date(), 20));
            expect(paths()).toContain(pupil);
            let hasBlinked = false;
            // The longest pause between two blinks is under five seconds.
            for (let waited = 0; waited < 5000 && !hasBlinked; waited += 50) {
                wait(50);
                hasBlinked = paths().includes(closedEye ?? '') && !paths().includes(pupil ?? '');
            }
            expect(hasBlinked).toBe(true);
        });

        it('stays happy at the goal, whatever happens', () => {
            const { paths, chameleon, wait } = drawBranch(addDays(new Date(), -1));
            for (let waited = 0; waited < 5000; waited += 100) {
                wait(100);
                expect(paths()).toContain(happyEye);
            }
            fireEvent(chameleon, 'pressIn');
            wait(300);
            fireEvent(chameleon, 'pressOut');
            wait(5000);
            expect(paths()).toContain(happyEye);
        });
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
