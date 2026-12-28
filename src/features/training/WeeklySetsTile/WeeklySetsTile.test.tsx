import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BODY_PARTS } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import WeeklySetsTile from './WeeklySetsTile';
import type { PlanEndurance } from '../useEndurance';
import { BACK_MUSCLES, FRONT_MUSCLES } from './figureShapes';

const NO_ENDURANCE: PlanEndurance = { focus: 'strength', week: null, loads: [], loadOf: new Map() };
const BOXING: PlanEndurance = { ...NO_ENDURANCE, focus: 'both', week: { minutes: 54, sports: ['boxing'], share: 0.72, missing: 21 } };
const renderTile = (endurance: PlanEndurance, onPress = jest.fn()) =>
    render(<ThemeProvider><WeeklySetsTile statusOf={new Map([['chest', 'best']])} endurance={endurance} onPress={onPress} /></ThemeProvider>);

describe('WeeklySetsTile', () => {
    it('opens the page with the bars', () => {
        const onPress = jest.fn();
        renderTile(NO_ENDURANCE, onPress);
        fireEvent.press(screen.getByTestId('training-weekly-sets'));
        expect(onPress).toHaveBeenCalled();
    });

    it('has a line for endurance beside the sets, and none without', () => {
        const { unmount } = renderTile(NO_ENDURANCE);
        expect(screen.queryByTestId('weekly-endurance')).toBeNull();
        unmount();
        renderTile(BOXING);
        expect(screen.getByTestId('weekly-endurance')).toBeTruthy();
        expect(screen.getByTestId('legend-best')).toBeTruthy();
    });

    it('shows the endurance on the figure when the plan has nothing else', () => {
        renderTile({ ...BOXING, focus: 'endurance' });
        expect(screen.getByText('WeeklySetsTile:titleEndurance')).toBeTruthy();
        expect(screen.getByTestId('legend-high')).toBeTruthy();
        expect(screen.queryByTestId('legend-best')).toBeNull();
    });

    it('draws every body part on one side at least', () => {
        const drawn = new Set([...FRONT_MUSCLES, ...BACK_MUSCLES].map(({ part }) => part));
        expect(BODY_PARTS.filter(part => !drawn.has(part))).toEqual([]);
    });
});
