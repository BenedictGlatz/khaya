import React from 'react';
import type { ComponentProps } from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { deleteWorkout, loadUserProfile, loadWorkouts, saveWorkout } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import type { LoggedSet, Workout } from '@core/training';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import { ThemeProvider } from '@theme/ThemeContext';
import { WorkoutDoneHost } from '../WorkoutDone';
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
const popTo = jest.fn();
const open = () => render(
    <ThemeProvider>
        <WorkoutScreen {...({ navigation: { goBack, popTo } } as unknown as ComponentProps<typeof WorkoutScreen>)} />
        <WorkoutDoneHost />
    </ThemeProvider>,
);
const lastSaved = () => jest.mocked(saveWorkout).mock.lastCall?.[0];
const pass = (milliseconds: number): void => act(() => { jest.advanceTimersByTime(milliseconds); });
// Another exercise after the squats.
const twoExercises: Workout = { ...workout, exercises: [...workout.exercises, { id: 'e2', exerciseId: 'pullUpWide', name: 'Pull-ups', rest: 120, sets: [{ kg: null, reps: 6, at: null }] }] };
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
        fireEvent.changeText(await findByTestId('workout-squat-kg'), '62,5');
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets.map(set => set.kg)).toEqual([62.5, 62.5]));
        fireEvent.press(getByTestId('workout-squat-kg-more'));
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets.map(set => set.kg)).toEqual([65, 65]));
        // The fields belong to the set to do now.
        fireEvent.press(getByTestId('workout-squat-1-done'));
        fireEvent.press(getByTestId('workout-squat-reps-less'));
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets.map(set => set.reps)).toEqual([8, 7]));
        fireEvent.changeText(getByTestId('workout-squat-kg'), '');
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets[1]?.kg).toBeNull());
    });

    it('says why a weight is proposed, and nothing for a reason it does not know', async () => {
        const withReason = (reason: unknown): Workout => ({ ...workout, exercises: workout.exercises.map(exercise => ({ ...exercise, reason }) as Workout['exercises'][number]) });
        jest.mocked(loadWorkouts).mockResolvedValue([withReason({ kind: 'raise', reps: 12, step: 2.5 })]);
        const first = open();
        expect(await first.findByTestId('workout-squat-reason')).toHaveTextContent('progression:raise');
        first.unmount();
        jest.mocked(loadWorkouts).mockResolvedValue([withReason({ kind: 'wave' })]);
        expect(await open().findByTestId('workout-squat-reason')).toHaveTextContent('');
    });

    it('brings the rest after a set large, extends it, and lets it go by itself', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        pass(1000);
        expect(getByTestId('rest-left')).toHaveTextContent('2:59');
        expect(getByTestId('rest-next')).toHaveTextContent(/nextSet/);
        fireEvent.press(getByTestId('rest-extend'));
        pass(9000);
        expect(getByTestId('rest-left')).toHaveTextContent('3:20');
        pass(201_000);
        // It slides away.
        pass(1000);
        expect(queryByTestId('rest-left')).toBeNull();
        expect(queryByTestId('rest-capsule')).toBeNull();
    });

    it('makes the rest small and large again', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        pass(1000);
        fireEvent.press(getByTestId('rest-backdrop'));
        pass(1000);
        expect(queryByTestId('rest-left')).toBeNull();
        expect(getByTestId('rest-capsule')).toHaveTextContent('2:58');
        fireEvent.press(getByTestId('rest-capsule'));
        pass(1000);
        fireEvent.press(getByTestId('rest-close'));
        pass(1000);
        expect(queryByTestId('rest-left')).toBeNull();
        expect(queryByTestId('rest-capsule')).toBeNull();
    });

    it('starts the rest small when the settings say so', async () => {
        jest.mocked(loadUserProfile).mockResolvedValueOnce({ settings: { restStartsSmall: true } } as unknown as UserProfile);
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        pass(1000);
        expect(getByTestId('rest-capsule')).toHaveTextContent('2:59');
        expect(queryByTestId('rest-left')).toBeNull();
    });

    it('takes a set back, and with it its rest', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        const first = await findByTestId('workout-squat-1-done');
        fireEvent.press(first);
        fireEvent.press(getByTestId('workout-squat-1-done'));
        pass(1000);
        expect(queryByTestId('rest-left')).toBeNull();
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets.map(set => set.at)).toEqual([null, null]));
    });

    it('goes on to the next exercise by itself, and to any other on a tap', async () => {
        jest.mocked(loadWorkouts).mockResolvedValue([twoExercises]);
        const { findByTestId, getByTestId, queryByTestId } = open();
        // The machine is taken: the second one first.
        fireEvent.press(await findByTestId('workout-pullUpWide-open'));
        expect(getByTestId('workout-squat-open')).toBeTruthy();
        fireEvent.press(getByTestId('workout-pullUpWide-1-done'));
        // Its tick is seen before it closes; the rest already names what comes next, and lets another be chosen.
        expect(getByTestId('workout-pullUpWide-1-done')).toBeTruthy();
        pass(1000);
        expect(getByTestId('workout-pullUpWide-open')).toBeTruthy();
        expect(getByTestId('workout-squat-1-done')).toBeTruthy();
        expect(getByTestId('rest-next')).toHaveTextContent(/nextExercise/);
        fireEvent.press(getByTestId('rest-choose'));
        pass(1000);
        expect(getByTestId('rest-capsule')).toBeTruthy();
        expect(queryByTestId('rest-left')).toBeNull();
    });

    it('ends by itself after the last set with a "Done!", unless that is taken back', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        fireEvent.press(getByTestId('workout-squat-2-done'));
        fireEvent.press(getByTestId('workout-squat-2-done'));
        await act(async () => { jest.advanceTimersByTime(2000); });
        expect(queryByTestId('workout-done')).toBeNull();
        fireEvent.press(getByTestId('workout-squat-2-done'));
        await act(async () => { jest.advanceTimersByTime(1000); });
        expect(getByTestId('workout-done-detail')).toBeTruthy();
        expect(lastSaved()?.endedAt).toBeNull();
        await act(async () => { jest.advanceTimersByTime(4000); });
        expect(popTo).toHaveBeenCalledWith('Tabs', { screen: 'Training' });
        expect(lastSaved()?.endedAt).not.toBeNull();
        expect(lastSaved()?.exercises[0]?.sets).toHaveLength(2);
    });

    it('goes on with the workout after a slip, by the arrow on "Done!"', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        fireEvent.press(getByTestId('workout-squat-2-done'));
        await act(async () => { jest.advanceTimersByTime(1500); });
        fireEvent.press(getByTestId('workout-done-back'));
        await act(async () => { jest.advanceTimersByTime(5000); });
        expect(queryByTestId('workout-done')).toBeNull();
        expect(popTo).not.toHaveBeenCalled();
        expect(lastSaved()?.endedAt).toBeNull();
        // It ends on a tap, or with the next last set.
        fireEvent.press(getByTestId('workout-end'));
        await act(async () => { jest.advanceTimersByTime(4000); });
        expect(popTo).toHaveBeenCalledTimes(1);
        await act(async () => { jest.advanceTimersByTime(3000); });
    });

    it('adds a set and leaves one out from the menu', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-options'));
        fireEvent.press(getByTestId('workout-squat-add'));
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets).toHaveLength(3));
        fireEvent.press(getByTestId('workout-squat-options'));
        fireEvent.press(getByTestId('workout-squat-remove'));
        await waitFor(() => expect(lastSaved()?.exercises[0]?.sets).toHaveLength(2));
    });

    it('asks before it ends with open sets, and keeps what was done', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('workout-squat-1-done'));
        fireEvent.press(getByTestId('workout-end'));
        expect(popTo).not.toHaveBeenCalled();
        await act(async () => { asked[0]?.onConfirm?.(); });
        expect(lastSaved()?.endedAt).toBe(new Date(START.getTime() + 60_000).toISOString());
        expect(lastSaved()?.exercises[0]?.sets).toHaveLength(1);
        expect(popTo).toHaveBeenCalledWith('Tabs', { screen: 'Training' });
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
        fireEvent.press(await findByTestId('workout-squat-options'));
        fireEvent.press(getByTestId('workout-squat-progress'));
        expect(getByTestId('progress-caption-kg')).toBeTruthy();
        fireEvent.press(getByTestId('progress-reps'));
        expect(getByTestId('progress-caption-reps')).toBeTruthy();
    });

    it('ticks a stretch off by side, or lets the timer do it (#512)', async () => {
        const sides = (seconds?: number): LoggedSet[] => (['left', 'right'] as const).map(side => ({ kg: null, reps: seconds ? 0 : 12, at: null, side, ...(seconds ? { seconds } : {}) }));
        jest.mocked(loadWorkouts).mockResolvedValue([{ ...workout, exercises: [
            { id: 'e1', exerciseId: 'legSwings', name: 'Leg swings', rest: 10, sets: sides() },
            { id: 'e2', exerciseId: 'hipFlexorStretch', name: 'Hip flexor', rest: 10, measure: 'holds', sets: sides(20) },
        ] }]);
        const { findByTestId, getByTestId, queryByTestId } = open();
        const swing = await findByTestId('workout-legSwings-1-done');
        await act(async () => { fireEvent.press(swing); });
        expect(lastSaved()?.exercises[0]?.sets.map(set => set.at)).toEqual([60, null]);
        // Only what goes by time has a timer.
        expect(queryByTestId('workout-legSwings-timer')).toBeNull();
        fireEvent.press(getByTestId('workout-hipFlexorStretch-timer'));
        expect(queryByTestId('rest-left')).toBeNull();
        await act(async () => { jest.advanceTimersByTime(20_100); });
        expect(lastSaved()?.exercises[1]?.sets.map(set => set.at)).toEqual([80, null]);
        fireEvent.press(getByTestId('timer-close'));
        // The timer goes on where it was left: with the first side still open.
        fireEvent.press(getByTestId('workout-hipFlexorStretch-timer'));
        expect(getByTestId('timer-place')).toHaveTextContent(/rightSide/);
    });

    it('goes back when no workout is under way', async () => {
        jest.mocked(loadWorkouts).mockResolvedValue([before('w1', '2026-12-16', 60)]);
        open();
        await waitFor(() => expect(goBack).toHaveBeenCalled());
    });

    it('takes how strenuous rounds were with one tap, and stores nothing for as usual', async () => {
        const boxing: Workout = { ...workout, exercises: [{ id: 'e1', exerciseId: 'heavyBag', name: 'Bag', rest: 60, measure: 'rounds', sets: [{ kg: null, reps: 0, seconds: 180, at: null }] }] };
        jest.mocked(loadWorkouts).mockResolvedValue([boxing]);
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('workout-heavyBag-effort-easy'));
        await waitFor(() => expect(lastSaved()?.exercises[0]?.effort).toBe('easy'));
        fireEvent.press(getByTestId('workout-heavyBag-effort-hard'));
        await waitFor(() => expect(lastSaved()?.exercises[0]).not.toHaveProperty('effort'));
    });

    it('does not ask that about sets', async () => {
        const { findByTestId, queryByTestId } = open();
        await findByTestId('workout-squat');
        expect(queryByTestId('workout-squat-effort-easy')).toBeNull();
    });
});
