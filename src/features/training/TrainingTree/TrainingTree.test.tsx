import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { Gain, TrainingSplit, Workout } from '@core/training';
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

    it('grows the branch of a training done on the workout page, and says what went better', () => {
        const props = show();
        const boxed: Workout = { ...done, id: 'w2', date: TUESDAY, dayId: 'box', dayName: 'Boxing' };
        const after = treeRows({ ...source, workouts: [done, boxed] }, TUESDAY);
        const gainOf = (): Gain => ({ name: 'Cable rows', by: 'kg', amount: 2.5 });
        screen.rerender(<ThemeProvider><TrainingTree {...props} rows={after} gainOf={gainOf} /></ThemeProvider>);
        // While the chameleon goes on to the next training nothing of the tree has changed places.
        expect(screen.getByTestId('tree-gain')).toHaveStyle({ opacity: 0 });
        act(() => { jest.advanceTimersByTime(3000); });
        expect(screen.getByTestId('tree-gain')).toHaveStyle({ opacity: 1 });
        expect(screen.getByText('Cable rows')).toBeTruthy();
    });

    it('takes the branch back in front of the user, with what it said', () => {
        const boxed: Workout = { ...done, id: 'w2', date: TUESDAY, dayId: 'box', dayName: 'Boxing' };
        const gainOf = (): Gain => ({ name: 'Cable rows', by: 'kg', amount: 2.5 });
        const props = show({ rows: treeRows({ ...source, workouts: [done, boxed] }, TUESDAY), gainOf });
        expect(screen.getByTestId('tree-gain')).toHaveStyle({ opacity: 1 });
        screen.rerender(<ThemeProvider><TrainingTree {...props} rows={today} /></ThemeProvider>);
        // Folding, not gone at once.
        expect(screen.getByTestId('tree-gain')).toBeTruthy();
        act(() => { jest.advanceTimersByTime(1000); });
        expect(screen.queryByTestId('tree-gain')).toBeNull();
        expect(screen.getByTestId('tree-play-1')).toBeTruthy();
    });

    it('waits under "Done!" with the branch, also when it was not seen before', () => {
        const boxed: Workout = { ...done, id: 'w2', date: TUESDAY, dayId: 'box', dayName: 'Boxing' };
        const rows = treeRows({ ...source, workouts: [done, boxed] }, TUESDAY);
        const gainOf = (): Gain => ({ name: 'Cable rows', by: 'kg', amount: 2.5 });
        const props = show({ rows, gainOf, isShown: false, doneWorkoutId: 'w2' });
        screen.rerender(<ThemeProvider><TrainingTree {...props} isShown /></ThemeProvider>);
        act(() => { jest.advanceTimersByTime(500); });
        expect(screen.getByTestId('tree-gain')).toHaveStyle({ opacity: 0 });
        // It does not grow twice once "Done!" is over.
        act(() => { jest.advanceTimersByTime(3000); });
        screen.rerender(<ThemeProvider><TrainingTree {...props} isShown doneWorkoutId={null} /></ThemeProvider>);
        expect(screen.getByTestId('tree-gain')).toHaveStyle({ opacity: 1 });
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
