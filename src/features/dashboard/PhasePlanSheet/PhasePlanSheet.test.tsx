import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { addDays } from '@core/utils/dates';
import type { PhasePlanRow } from '@features/dashboard/phasePlanRows';
import { ThemeProvider } from '@theme/ThemeContext';
import PhasePlanSheet from './PhasePlanSheet';

const rowOf = (changes: Partial<PhasePlanRow>): PhasePlanRow => ({
    index: null, phase: 'maintenance', start: addDays(new Date(), -30), end: addDays(new Date(), 10), goal: null, days: 10, startWeight: 95, endWeight: 95, calories: 2900, ...changes,
});
const CUT = rowOf({ index: 0, phase: 'cut', endWeight: 89.2, calories: 2200 });

const renderSheet = (rows: PhasePlanRow[]) => {
    const onOpen = jest.fn();
    const onAppend = jest.fn();
    const onClose = jest.fn();
    return { onOpen, onAppend, onClose, ...render(<ThemeProvider><PhasePlanSheet visible rows={rows} onOpen={onOpen} onAppend={onAppend} onClose={onClose} /></ThemeProvider>) };
};

describe('PhasePlanSheet', () => {
    it('lists the running phase and the planned ones, and opens each', () => {
        const { getByTestId, onOpen } = renderSheet([rowOf({}), CUT]);
        expect(getByTestId('phase-plan-running')).toHaveTextContent(/phaseNames:maintenance.*PhasePlanSheet:runsUntil/);
        expect(getByTestId('phase-plan-until-0')).toHaveTextContent('PhasePlanSheet:untilWithWeight');
        fireEvent.press(getByTestId('phase-plan-0'));
        expect(onOpen).toHaveBeenLastCalledWith(0);
        fireEvent.press(getByTestId('phase-plan-running'));
        expect(onOpen).toHaveBeenLastCalledWith(null);
    });

    it('says when the running phase is over or has not begun, and leaves out what is not known', () => {
        const over = renderSheet([rowOf({ end: addDays(new Date(), -2), calories: null })]);
        expect(over.getByTestId('phase-plan-until-running')).toHaveTextContent('PhasePlanSheet:overSince');
        expect(over.queryByTestId('phase-plan-calories-running')).toBeNull();
        over.unmount();
        const ahead = renderSheet([rowOf({ start: addDays(new Date(), 2) }), { ...CUT, endWeight: null }]);
        expect(ahead.getByTestId('phase-plan-until-running')).toHaveTextContent('PhasePlanSheet:runsFromTo');
        expect(ahead.getByTestId('phase-plan-until-0')).toHaveTextContent('PhasePlanSheet:until');
    });

    it('adds a phase after asking which one, until the plan is full', () => {
        const { getByTestId, queryByTestId, onAppend, unmount } = renderSheet([rowOf({})]);
        expect(queryByTestId('planned-add-bulk')).toBeNull();
        fireEvent.press(getByTestId('planned-append'));
        fireEvent.press(getByTestId('planned-add-bulk'));
        expect(onAppend).toHaveBeenCalledWith('bulk');
        unmount();
        const full = renderSheet([rowOf({}), ...Array.from({ length: 6 }, (_, index) => ({ ...CUT, index }))]);
        expect(full.queryByTestId('planned-append')).toBeNull();
        fireEvent.press(full.getByTestId('phase-plan-done'));
        expect(full.onClose).toHaveBeenCalled();
    });
});
