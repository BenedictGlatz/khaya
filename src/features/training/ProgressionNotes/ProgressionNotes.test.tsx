import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { newPercentProgression, newRepsProgression, withEachExercise } from '@core/training';
import type { Exercise, LoggedSet, PlannedExercise, TrainingSplit, Workout } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import ProgressionNotes from './ProgressionNotes';

const cycle = newPercentProgression(200, '2026-11-02');
const planned = (id: string, more: Partial<PlannedExercise> = {}): PlannedExercise => ({ id, exerciseId: 'squat', sets: 3, reps: 5, drops: 0, progression: cycle, ...more });
const workout = (date: string, kg: number, reps: number): Workout => ({
    id: date, date, startedAt: `${date}T10:00:00.000Z`, endedAt: `${date}T11:00:00.000Z`, dayId: 'd', dayName: 'Legs',
    exercises: [{ id: 'heavy', exerciseId: 'squat', name: 'Squat', rest: 90, sets: [{ kg, reps, at: 1 } satisfies LoggedSet] }],
});

const show = (exercises: PlannedExercise[], workouts: Workout[], today: string) => {
    const split: TrainingSplit = { id: 's', name: 'Plan', createdAt: '', days: [{ id: 'd', name: 'Legs', exercises }] };
    const onChangeAll = jest.fn();
    const onOpenDay = jest.fn();
    const exerciseById = new Map([['squat', { id: 'squat', name: 'Squat' } as Exercise]]);
    render(<ThemeProvider><ProgressionNotes split={split} exerciseById={exerciseById} workouts={workouts} today={today} onChangeAll={onChangeAll} onOpenDay={onOpenDay} /></ThemeProvider>);
    return { onOpenDay, changed: () => withEachExercise(split, onChangeAll.mock.calls[0]?.[0]).days[0]?.exercises.map(({ progression }) => progression) };
};

describe('ProgressionNotes', () => {
    it('is empty within a cycle and marks the deload week', () => {
        show([planned('heavy')], [], '2026-11-10');
        expect(screen.toJSON()).toBeNull();
        show([planned('heavy')], [], '2026-12-15');
        expect(screen.getByTestId('training-deload')).toBeTruthy();
        expect(screen.queryByTestId('progression-note-heavy')).toBeNull();
    });

    it('suggests a new max once for an exercise planned twice, and gives it to both', () => {
        const { changed, onOpenDay } = show([planned('heavy'), planned('light')], [workout('2026-12-08', 175, 5)], '2026-12-22');
        expect(screen.queryByTestId('progression-note-light')).toBeNull();
        fireEvent.press(screen.getByTestId('progression-note-heavy-other'));
        expect(onOpenDay).toHaveBeenCalledWith(expect.objectContaining({ id: 'd' }));
        fireEvent.press(screen.getByTestId('progression-note-heavy-take'));
        expect(changed()).toEqual([{ ...cycle, max: 205, from: '2026-12-21' }, { ...cycle, max: 205, from: '2026-12-21' }]);
    });

    it('offers to keep the old max, alone when there is nothing to estimate from', () => {
        const { changed } = show([planned('heavy')], [], '2026-12-22');
        expect(screen.queryByTestId('progression-note-heavy-take')).toBeNull();
        fireEvent.press(screen.getByTestId('progression-note-heavy-keep'));
        expect(changed()).toEqual([{ ...cycle, from: '2026-12-21' }]);
    });

    it('proposes a lighter week when nothing improves, to take or to close', () => {
        const range = newRepsProgression(8);
        const stuck = ['2026-12-01', '2026-12-05', '2026-12-09', '2026-12-13'].map(date => workout(date, 80, 9));
        const { changed } = show([planned('heavy', { progression: range })], stuck, '2026-12-14');
        fireEvent.press(screen.getByTestId('progression-note-heavy-lighter'));
        expect(changed()).toEqual([{ ...range, lighterFrom: '2026-12-14' }]);
        screen.unmount();
        const closed = show([planned('heavy', { progression: range })], stuck, '2026-12-14');
        fireEvent.press(screen.getByTestId('progression-note-heavy-dismiss'));
        expect(closed.changed()).toEqual([{ ...range, hintClosed: '2026-12-14' }]);
    });
});
