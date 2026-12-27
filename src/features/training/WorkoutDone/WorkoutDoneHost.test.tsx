import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@theme/ThemeContext';
import { COVERED_MS, DONE_MOTION_MS, LEAVE_MS, SHOWN_MS } from './doneMotion';
import WorkoutDoneHost from './WorkoutDoneHost';
import { celebrateWorkout, tellSpot } from './workoutDoneStore';

const onLeave = jest.fn();
const onBack = jest.fn();
// In small steps, so that what one timer brings can start the next.
const pass = async (ms: number): Promise<void> => {
    for (let left = ms; left > 0; left -= 50) await act(async () => { jest.advanceTimersByTime(Math.min(50, left)); });
};
const show = (sets: number | null = 17): void => {
    render(<ThemeProvider><WorkoutDoneHost /></ThemeProvider>);
    act(() => celebrateWorkout({ id: 'w', sets, minutes: 64, from: { x: 200, y: 500 }, onLeave, onBack }));
};

describe('WorkoutDoneHost', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        onLeave.mockResolvedValue(true);
    });
    afterEach(async () => {
        // Whatever is still shown would stay for the next test.
        await pass(10_000);
        jest.useRealTimers();
    });

    it('shows what was done, leaves by itself and shrinks to where the tree says', async () => {
        show();
        expect(screen.getByTestId('workout-done-detail')).toHaveTextContent('WorkoutDone:setsIn');
        await pass(LEAVE_MS - 100);
        expect(onLeave).not.toHaveBeenCalled();
        await pass(200);
        expect(onLeave).toHaveBeenCalledTimes(1);
        act(() => tellSpot({ x: 65, y: 333 }));
        await pass(SHOWN_MS - LEAVE_MS + DONE_MOTION_MS.land + 200);
        expect(screen.queryByTestId('workout-done')).toBeNull();
    });

    it('fades when no tree answers', async () => {
        show(null);
        expect(screen.getByTestId('workout-done-detail')).toHaveTextContent('WorkoutDone:minutes');
        await pass(SHOWN_MS + 100);
        expect(screen.getByTestId('workout-done')).toBeTruthy();
        await pass(1700);
        expect(screen.queryByTestId('workout-done')).toBeNull();
    });

    it('is skipped by a tap, once it covers the page', async () => {
        show();
        fireEvent.press(screen.getByTestId('workout-done-skip'));
        await pass(COVERED_MS + 50);
        expect(onLeave).not.toHaveBeenCalled();
        fireEvent.press(screen.getByTestId('workout-done-skip'));
        await pass(10);
        expect(onLeave).toHaveBeenCalledTimes(1);
    });

    it('goes back to the workout by its arrow, and to the page when it could not be stored', async () => {
        show();
        await pass(1000);
        fireEvent.press(screen.getByTestId('workout-done-back'));
        expect(onBack).toHaveBeenCalledTimes(1);
        await pass(5000);
        expect(onLeave).not.toHaveBeenCalled();
        expect(screen.queryByTestId('workout-done')).toBeNull();
        onLeave.mockResolvedValue(false);
        act(() => celebrateWorkout({ id: 'w', sets: 1, minutes: 1, from: null, onLeave, onBack }));
        await pass(SHOWN_MS + 50);
        expect(screen.queryByTestId('workout-done')).toBeNull();
    });
});
