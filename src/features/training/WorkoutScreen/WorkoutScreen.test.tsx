import React from 'react';
import type { ComponentProps } from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { deleteWorkout, loadWorkouts, saveWorkout } from '@core/storage';
import type { Workout } from '@core/training';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import { ThemeProvider } from '@theme/ThemeContext';
import WorkoutScreen from './WorkoutScreen';

const START = new Date(2026, 11, 23, 18, 0);
const workout: Workout = {
    id: 'w2', date: '2026-12-23', startedAt: START.toISOString(), endedAt: null, dayId: 'd1', dayName: 'Push',
    exercises: [{ id: 'e1', exerciseId: 'squat', name: 'Squat', rest: 180, sets: [{ kg: 60, reps: 8, at: null }, { kg: 60, reps: 8, at: null }] }],
};
const before = (id: string, date: string, kg: number): Workout => ({
    ...workout, id, date, startedAt: `${date}T18:00:00.000Z`, endedAt: `${date}T19:00:00.000Z`,
    exercises: [{ id: 'e1', exerciseId: 'squat', name: 'Squat', rest: 180, sets: [{ kg, reps: 8, at: 60 }] }],
});
const goBack = jest.fn();
const open = () => render(
    <ThemeProvider><WorkoutScreen {...({ navigation: { goBack } } as unknown as ComponentProps<typeof WorkoutScreen>)} /></ThemeProvider>,
);
const lastSaved = () => jest.mocked(saveWorkout).mock.lastCall?.[0];
let asked: AlertRequest[] = [];

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date(START.getTime() + 60_000) });
    asked = [];
    setAlertPresenter(request => { asked.push(request); });
    jest.mocked(loadWorkouts).mockResolvedValue([before('w0', '2026-12-09', 50), before('w1', '2026-12-16', 60), workout]);
});
afterEach(() => {
    setAlertPresenter(null);
    jest.useRealTimers();
});

describe('WorkoutScreen', () => {
    it('stores a changed weight at once and hands it on to the next set', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.changeText(await findByTestId('workout-squat-1-kg'), '62,5');
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets.map(set => set.kg)).toEqual([62.5, 62.5]));
        fireEvent.changeText(getByTestId('workout-squat-2-reps'), '6');
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets[1]?.reps).toBe(6));
        fireEvent.changeText(getByTestId('workout-squat-1-kg'), '');
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets[0]?.kg).toBeNull());
    });

    it('counts the rest down after a set, extends it and puts it away', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        expect(getByTestId('rest-left')).toHaveTextContent('3:00');
        act(() => { jest.advanceTimersByTime(10_000); });
        expect(getByTestId('rest-left')).toHaveTextContent('2:50');
        fireEvent.press(getByTestId('rest-extend'));
        act(() => { jest.advanceTimersByTime(1000); });
        expect(getByTestId('rest-left')).toHaveTextContent('3:19');
        act(() => { jest.advanceTimersByTime(200_000); });
        expect(getByTestId('rest-left')).toHaveTextContent('0:00');
        fireEvent.press(getByTestId('rest-close'));
        expect(queryByTestId('rest-bar')).toBeNull();
    });

    it('asks before it ends with open sets, and keeps what was done', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        fireEvent.press(getByTestId('workout-end'));
        expect(goBack).not.toHaveBeenCalled();
        await act(async () => { asked[0]?.onConfirm?.(); });
        expect(lastSaved()?.endedAt).toBe(new Date(START.getTime() + 60_000).toISOString());
        expect(lastSaved()?.exercises[0]?.sets).toHaveLength(1);
        expect(goBack).toHaveBeenCalled();
    });

    it('discards a workout in which nothing was done', async () => {
        const { findByTestId } = open();
        fireEvent.press(await findByTestId('workout-end'));
        await act(async () => { asked[0]?.onConfirm?.(); });
        expect(deleteWorkout).toHaveBeenCalledWith('w2');
        expect(goBack).toHaveBeenCalled();
    });

    it('shows how an exercise went, by weight or by reps', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-progress'));
        expect(getByTestId('progress-caption-kg')).toBeTruthy();
        fireEvent.press(getByTestId('progress-reps'));
        expect(getByTestId('progress-caption-reps')).toBeTruthy();
    });

    it('goes back when no workout is under way', async () => {
        jest.mocked(loadWorkouts).mockResolvedValue([before('w1', '2026-12-16', 60)]);
        open();
        await waitFor(() => expect(goBack).toHaveBeenCalled());
    });
});
