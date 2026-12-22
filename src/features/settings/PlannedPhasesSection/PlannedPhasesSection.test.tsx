import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import type { PlannedPhase } from '@core/calculations';
import { addDays } from '@core/utils/dates';
import PlannedPhasesSection from './PlannedPhasesSection';

const renderSection = (planned: PlannedPhase[]) => {
    const onChange = jest.fn();
    const phaseEnd = addDays(new Date(), 10);
    return { onChange, ...render(<ThemeProvider><PlannedPhasesSection planned={planned} phaseEnd={phaseEnd} onChange={onChange} /></ThemeProvider>) };
};

describe('PlannedPhasesSection', () => {
    it('adds a phase of twelve weeks at the end', () => {
        const { getByTestId, onChange } = renderSection([{ phase: 'cut', weeks: 4 }]);
        fireEvent.press(getByTestId('planned-add-bulk'));
        expect(onChange).toHaveBeenCalledWith([{ phase: 'cut', weeks: 4 }, { phase: 'bulk', weeks: 12 }]);
    });

    it('changes the length of one phase and removes another', () => {
        const { getByTestId, onChange } = renderSection([{ phase: 'cut', weeks: 4 }, { phase: 'bulk', weeks: 8 }]);
        fireEvent.press(getByTestId('planned-weeks-1-more'));
        expect(onChange).toHaveBeenLastCalledWith([{ phase: 'cut', weeks: 4 }, { phase: 'bulk', weeks: 9 }]);
        fireEvent.press(getByTestId('planned-remove-0'));
        expect(onChange).toHaveBeenLastCalledWith([{ phase: 'bulk', weeks: 8 }]);
    });

    it('offers no more phases once the plan is full', () => {
        const full: PlannedPhase[] = Array.from({ length: 6 }, () => ({ phase: 'cut', weeks: 1 }));
        expect(renderSection(full).queryByTestId('planned-add-cut')).toBeNull();
    });
});
