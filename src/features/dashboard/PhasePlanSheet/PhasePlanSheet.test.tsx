import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import type { PlannedPhase } from '@core/calculations';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import PhasePlanSheet from './PhasePlanSheet';
import type { PhasePlanSheetProps } from './PhasePlanSheet';

const CUT: PlannedPhase = { phase: 'cut', weeks: 4 };
const BULK: PlannedPhase = { phase: 'bulk', weeks: 8 };
const DAYS_LEFT = 10;

const renderSheet = (planned: PlannedPhase[], props: Partial<PhasePlanSheetProps> = {}) => {
    const onChange = jest.fn();
    const onClose = jest.fn();
    const onPickEnd = jest.fn();
    const range = { start: addDays(new Date(), -30), end: addDays(new Date(), DAYS_LEFT) };
    const view = render(
        <ThemeProvider>
            <PhasePlanSheet
                visible phase="maintenance" range={range} planned={planned} weightsAtEnd={[]}
                onChange={onChange} onPickEnd={onPickEnd} onClose={onClose} {...props}
            />
        </ThemeProvider>,
    );
    return { ...view, onChange, onClose, onPickEnd };
};

describe('PhasePlanSheet', () => {
    it('shows the running phase with its end, which can be changed', () => {
        const { getByTestId, onPickEnd } = renderSheet([]);
        expect(getByTestId('phase-plan-running')).toHaveTextContent(/phaseNames:maintenance.*PhasePlanSheet:runsUntil/);
        fireEvent.press(getByTestId('phase-plan-end'));
        expect(onPickEnd).toHaveBeenCalled();
    });

    it('says when the running phase is over or has not begun', () => {
        const over = renderSheet([], { range: { start: addDays(new Date(), -30), end: addDays(new Date(), -2) } });
        expect(over.getByTestId('phase-plan-running')).toHaveTextContent(/overSince/);
        over.unmount();
        const ahead = renderSheet([], { range: { start: addDays(new Date(), 2), end: addDays(new Date(), 30) } });
        expect(ahead.getByTestId('phase-plan-running')).toHaveTextContent(/runsFromTo/);
    });

    it('adds a phase of twelve weeks at the end, after asking which one', () => {
        const { getByTestId, queryByTestId, onChange } = renderSheet([CUT]);
        expect(queryByTestId('planned-add-bulk')).toBeNull();
        fireEvent.press(getByTestId('planned-append'));
        fireEvent.press(getByTestId('planned-add-bulk'));
        expect(onChange).toHaveBeenCalledWith([CUT, { phase: 'bulk', weeks: 12 }]);
        expect(getByTestId('planned-append')).toBeTruthy();
    });

    it('changes the length of one phase and removes another', () => {
        const { getByTestId, onChange } = renderSheet([CUT, BULK]);
        fireEvent.press(getByTestId('planned-weeks-1-more'));
        expect(onChange).toHaveBeenLastCalledWith([CUT, { ...BULK, weeks: 9 }]);
        fireEvent.press(getByTestId('planned-remove-0'));
        expect(onChange).toHaveBeenLastCalledWith([BULK]);
    });

    it('sorts the phases, but not past the ends; a single one has nothing to sort', () => {
        const { getByTestId, onChange, unmount } = renderSheet([CUT, BULK]);
        fireEvent.press(getByTestId('planned-down-0'));
        expect(onChange).toHaveBeenLastCalledWith([BULK, CUT]);
        fireEvent.press(getByTestId('planned-up-1'));
        expect(onChange).toHaveBeenLastCalledWith([BULK, CUT]);
        expect(getByTestId('planned-up-0')).toBeDisabled();
        expect(getByTestId('planned-down-1')).toBeDisabled();
        unmount();
        expect(renderSheet([CUT]).queryByTestId('planned-up-0')).toBeNull();
    });

    it('names the weight to expect at the end of a phase where it is known', () => {
        const end = toLocalISODate(addDays(new Date(), DAYS_LEFT + CUT.weeks * 7));
        const { getByTestId } = renderSheet([CUT, BULK], { weightsAtEnd: [{ date: end, weight: 89.2, phaseEnd: true }] });
        expect(getByTestId('planned-dates-0')).toHaveTextContent('PhasePlanSheet:untilWithWeight');
        expect(getByTestId('planned-dates-1')).toHaveTextContent('PhasePlanSheet:until');
    });

    it('offers no more phases once the plan is full, and closes with its button', () => {
        const { getByTestId, queryByTestId, onClose } = renderSheet(Array.from({ length: 6 }, () => CUT));
        expect(queryByTestId('planned-append')).toBeNull();
        fireEvent.press(getByTestId('phase-plan-done'));
        expect(onClose).toHaveBeenCalled();
    });
});
