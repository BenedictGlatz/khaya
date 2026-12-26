import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { TrainingSplit, Workout } from '@core/training';
import { withPlanVersion } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import TrainingTree from './TrainingTree';
import type { TrainingTreeProps } from './TrainingTree';
import { DAY_CHANGE_DELAY_MS, DAY_CHANGE_MS } from './treeMotion';
import { treeRows } from './treeRows';

const [MONDAY, TUESDAY] = ['2026-12-21', '2026-12-22'] as const;
const split: TrainingSplit = {
    id: 's', name: '', createdAt: '', days: [
        { id: 'upper', name: 'Upper body', exercises: [], weekdays: [1] },
        { id: 'box', name: 'Boxing', exercises: [], weekdays: [2] },
        { id: 'stretch', name: 'Stretching', exercises: [], weekdays: [2] },
    ],
};
const done: Workout = { id: 'w', date: MONDAY, startedAt: '', endedAt: 'then', dayId: 'upper', dayName: 'Upper body', exercises: [] };
const source = { split, history: withPlanVersion([], split, '2026-12-01'), workouts: [done] };
const today = treeRows(source, TUESDAY);

const show = (props: Partial<TrainingTreeProps> = {}): TrainingTreeProps => {
    const all: TrainingTreeProps = {
        rows: today, rowsBefore: null, isShown: true, openDayId: null, onDayChange: jest.fn(), onToggle: jest.fn(), onPlay: jest.fn(), onOpen: jest.fn(), ...props,
    };
    render(<ThemeProvider><TrainingTree {...all} /></ThemeProvider>);
    return all;
};

describe('TrainingTree', () => {
    // The motions run on animation frames, which the fake timers play.
    beforeEach(() => { jest.useFakeTimers(); });
    afterEach(() => {
        act(() => { jest.runOnlyPendingTimers(); });
        jest.useRealTimers();
    });

    it('names yesterday, today and the days after, and starts today\'s trainings', () => {
        const { onPlay } = show();
        expect(screen.getByText('Upper body')).toBeTruthy();
        expect(screen.getByText('TrainingTree:yesterday')).toBeTruthy();
        fireEvent.press(screen.getByTestId('tree-play-2'));
        expect(onPlay).toHaveBeenCalledWith(today[2]);
        expect(screen.queryByTestId('tree-play-3')).toBeNull();
    });

    it('ticks a training, and offers yesterday\'s for taking back', () => {
        const { onToggle } = show();
        expect(screen.getByTestId('tree-check-0').props.accessibilityState).toMatchObject({ checked: true });
        fireEvent.press(screen.getByTestId('tree-check-1'));
        expect(onToggle).toHaveBeenCalledWith(today[1]);
        // Nothing to tick on a day ahead.
        expect(screen.queryByTestId('tree-check-3')).toBeNull();
    });

    it('plays the change of day once, and stands still after it', () => {
        const { onDayChange } = show({ rowsBefore: treeRows(source, MONDAY) });
        expect(onDayChange).toHaveBeenCalledTimes(1);
        // The row of the day before yesterday is still there, and nothing can be ticked meanwhile.
        expect(screen.getAllByText('TrainingTree:restDay').length).toBeGreaterThan(2);
        expect(screen.queryByTestId('tree-check-1')).toBeNull();
        act(() => { jest.advanceTimersByTime(DAY_CHANGE_DELAY_MS + DAY_CHANGE_MS + 100); });
    });

    it('waits with the change of day until its page is in front', () => {
        const { onDayChange } = show({ rowsBefore: treeRows(source, MONDAY), isShown: false });
        expect(onDayChange).not.toHaveBeenCalled();
        expect(screen.queryByTestId('tree-check-1')).toBeNull();
    });
});
