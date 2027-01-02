import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { addDays, toLocalISODate } from '@core/utils/dates';
import type { PhasePlanRow } from '@features/dashboard/phasePlanRows';
import { ThemeProvider } from '@theme/ThemeContext';
import PhaseGoalSheet from './PhaseGoalSheet';
import type { PhaseGoalSheetProps } from './PhaseGoalSheet';

const START = addDays(new Date(), 19);
const CUT: PhasePlanRow = { index: 0, phase: 'cut', start: START, end: addDays(START, 83), goal: null, days: 84, startWeight: 95.6, endWeight: 91, calories: 2380 };
const BASIS = { tdee: 2800, weight: 95.6, phasePercents: { bulk: 10, cut: -15, maintenance: 3.5 }, manualOffset: 0 };

const renderSheet = (row: Partial<PhasePlanRow> = {}, props: Partial<PhaseGoalSheetProps> = {}) => {
    const handlers = { onSave: jest.fn(), onMove: jest.fn(), onRemove: jest.fn(), onPickEnd: jest.fn(), onClose: jest.fn() };
    const view = render(
        <ThemeProvider>
            <PhaseGoalSheet visible row={{ ...CUT, ...row }} setFrom={null} before="maintenance" hasNext basis={BASIS} {...handlers} {...props} />
        </ThemeProvider>,
    );
    const press = (id: string, times = 1): void => { for (let tap = 0; tap < times; tap += 1) fireEvent.press(view.getByTestId(id)); };
    return { ...view, ...handlers, press };
};

describe('PhaseGoalSheet', () => {
    it('starts with the general percentage and what it leads to', () => {
        const { getByTestId, queryByTestId } = renderSheet();
        expect(getByTestId('phase-goal-weeks')).toHaveTextContent(/^12/);
        expect(getByTestId('phase-goal-percent')).toHaveTextContent(/^−15/);
        expect(getByTestId('phase-goal-weight')).toHaveTextContent(/^91[.,]0/);
        expect(getByTestId('phase-goal-gentle')).toBeTruthy();
        expect(queryByTestId('phase-goal-reset')).toBeNull();
    });

    it('works out the calories of a weight and stores both length and goal at the end', () => {
        const { getByTestId, press, onSave } = renderSheet();
        // 91 and a bit, so the first tap goes to 91, then half a kilo each.
        press('phase-goal-weight-less', 5);
        expect(getByTestId('phase-goal-weight')).toHaveTextContent(/^89[.,]0/);
        expect(getByTestId('phase-goal-percent')).toHaveTextContent(/^−22/);
        expect(getByTestId('phase-goal-good')).toBeTruthy();
        press('phase-goal-weeks-more');
        expect(getByTestId('phase-goal-weight')).toHaveTextContent(/^89[.,]0/);
        expect(getByTestId('phase-goal-percent')).toHaveTextContent(/^−20/);
        expect(onSave).not.toHaveBeenCalled();
        press('phase-goal-done');
        expect(onSave).toHaveBeenCalledWith({ days: 91, goal: { kind: 'weight', weight: 89 } });
    });

    it('keeps the calories when they were set last, and goes back to the general ones', () => {
        const { getByTestId, press, onSave } = renderSheet({ goal: { kind: 'percent', percent: -20 } });
        press('phase-goal-weeks-less');
        expect(getByTestId('phase-goal-percent')).toHaveTextContent(/^−20/);
        press('phase-goal-reset');
        expect(getByTestId('phase-goal-percent')).toHaveTextContent(/^−15/);
        press('phase-goal-done');
        expect(onSave).toHaveBeenCalledWith({ days: 77, goal: null });
    });

    it('offers two ways out of a goal that is too fast, and may be planned anyway', () => {
        const { getByTestId, getByText, press, onSave } = renderSheet({ goal: { kind: 'weight', weight: 82 } });
        expect(getByTestId('phase-goal-tooFast')).toBeTruthy();
        expect(getByText('PhaseGoalSheet:anyway')).toBeTruthy();
        press('phase-goal-more-weeks');
        expect(getByTestId('phase-goal-weeks')).toHaveTextContent(/^15/);
        expect(getByTestId('phase-goal-good')).toBeTruthy();
        press('phase-goal-done');
        expect(onSave).toHaveBeenCalledWith({ days: 105, goal: { kind: 'weight', weight: 82 } });
    });

    it('never shows less than the least kcal', () => {
        const { getByTestId } = renderSheet({ startWeight: 60, goal: { kind: 'weight', weight: 55 }, days: 56 }, { basis: { ...BASIS, tdee: 1600 } });
        expect(getByTestId('phase-goal-warning')).toHaveTextContent(/leastReached/);
        // Eating 1200 kcal it is a good 0.36 kg a week.
        expect(getByTestId('phase-goal-pace')).toBeTruthy();
    });

    it('does not take a goal the wrong way round', () => {
        const { getByTestId, press, onSave } = renderSheet({ goal: { kind: 'weight', weight: 97 } });
        expect(getByTestId('phase-goal-wrong')).toHaveTextContent('PhaseGoalSheet:wrongCut');
        expect(getByTestId('phase-goal-done')).toBeDisabled();
        press('phase-goal-weight-less', 3);
        press('phase-goal-done');
        expect(onSave).toHaveBeenCalledWith({ days: 84, goal: { kind: 'weight', weight: 95.5 } });
    });

    it('has only a length for maintenance, and stores nothing unchanged', () => {
        const { queryByTestId, press, onSave, onClose } = renderSheet({ phase: 'maintenance' });
        expect(queryByTestId('phase-goal-weight')).toBeNull();
        press('phase-goal-done');
        expect(onSave).not.toHaveBeenCalled();
        expect(onClose).toHaveBeenCalled();
    });

    it('moves and removes a planned phase, and picks the end of the running one', () => {
        const planned = renderSheet({}, { hasNext: false });
        expect(planned.getByTestId('phase-goal-up')).toBeDisabled();
        expect(planned.getByTestId('phase-goal-down')).toBeDisabled();
        planned.press('phase-goal-remove');
        expect(planned.onRemove).toHaveBeenCalled();
        planned.unmount();
        const running = renderSheet({ index: null });
        expect(running.queryByTestId('phase-goal-remove')).toBeNull();
        running.press('phase-goal-end');
        expect(running.onPickEnd).toHaveBeenCalled();
    });

    it('counts the goal of the running phase from when it was set, and from today once changed', () => {
        // 100 kg four weeks ago, 92 in eight weeks: 0.67 kg a week, whatever the scale says today.
        const row = { index: null, days: 56, goal: { kind: 'weight', weight: 92 } as const, startWeight: 99 };
        const { getByTestId, press } = renderSheet({ ...row, end: addDays(new Date(), 56) }, { setFrom: { date: toLocalISODate(addDays(new Date(), -28)), weight: 100 } });
        expect(getByTestId('phase-goal-percent')).toHaveTextContent(/^−26/);
        press('phase-goal-weight-less');
        press('phase-goal-weight-more');
        // 7 kg in the eight weeks left.
        expect(getByTestId('phase-goal-percent')).toHaveTextContent(/^−34/);
    });
});
