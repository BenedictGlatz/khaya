import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { playSound } from '@core/sound';
import type { LoggedSet, Workout } from '@core/training';
import { ThemeProvider } from '@theme/ThemeContext';
import HoldTimerSheet from './HoldTimerSheet';

jest.mock('@core/sound', () => ({ playSound: jest.fn() }));

const START = new Date(2026, 11, 26, 18, 0);
const side = (which: 'left' | 'right'): LoggedSet => ({ kg: null, reps: 0, seconds: 20, at: null, side: which });
const workout: Workout = {
    id: 'w', date: '2026-12-26', startedAt: START.toISOString(), endedAt: null, dayId: 'd', dayName: 'Stretching', exercises: [
        { id: 'hip', exerciseId: 'hipFlexorStretch', name: 'Hip flexor', rest: 10, measure: 'holds', sets: [side('left'), side('right')] },
        { id: 'bag', exerciseId: 'heavyBag', name: 'Bag', rest: 60, measure: 'rounds', sets: [180, 180].map(seconds => ({ kg: null, reps: 0, seconds, at: null })) },
    ],
};
const onFinished = jest.fn();
const onClose = jest.fn();
const show = (exerciseId = 'hip') => render(
    <ThemeProvider><HoldTimerSheet visible workout={workout} start={{ exerciseId, set: 0, key: 1 }} onFinished={onFinished} onClose={onClose} /></ThemeProvider>,
);
const wait = (ms: number): void => act(() => { jest.advanceTimersByTime(ms); });
const time = () => screen.getByTestId('timer-time');
const heard = () => jest.mocked(playSound).mock.calls.map(([sound]) => sound);
const setsOf = (call: number) => (onFinished.mock.calls[call]?.[0] as { set: number }[]).map(({ set }) => set);

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: START });
});
afterEach(() => jest.useRealTimers());

describe('HoldTimerSheet', () => {
    it('counts a side down, confirms it, rests and goes on with the other', () => {
        show();
        expect(time()).toHaveTextContent('0:20');
        expect(screen.getByTestId('timer-up-next')).toHaveTextContent(/nextRight/);
        wait(16_900);
        expect(heard()).toEqual([]);
        wait(3_000);
        expect(heard()).toEqual(['tick', 'tick', 'tick']);
        wait(200);
        expect(setsOf(0)).toEqual([0]);
        expect(heard()).toHaveLength(4);
        expect(heard()[3]).toBe('done');
        expect(screen.getByTestId('timer-place')).toHaveTextContent(/rest/);
        wait(10_000);
        expect(time()).toHaveTextContent('0:20');
        wait(20_000);
        expect(setsOf(1)).toEqual([1]);
        expect(onClose).toHaveBeenCalled();
    });

    it('confirms everything that ran out behind a locked screen at once, with one sound', () => {
        show();
        wait(1_000);
        // The clock goes on, the page does not.
        jest.setSystemTime(START.getTime() + 60_000);
        wait(100);
        expect(onFinished).toHaveBeenCalledTimes(1);
        expect(setsOf(0)).toEqual([0, 1]);
        expect(heard()).toEqual(['done']);
        expect(onClose).toHaveBeenCalled();
    });

    it('stops and goes on, and skips without confirming', () => {
        show();
        wait(5_000);
        fireEvent.press(screen.getByTestId('timer-pause'));
        wait(30_000);
        expect(time()).toHaveTextContent('0:15');
        fireEvent.press(screen.getByTestId('timer-pause'));
        wait(1_000);
        expect(time()).toHaveTextContent('0:14');
        fireEvent.press(screen.getByTestId('timer-back'));
        expect(time()).toHaveTextContent('0:20');
        fireEvent.press(screen.getByTestId('timer-next'));
        expect(screen.getByTestId('timer-place')).toHaveTextContent(/rightSide/);
        fireEvent.press(screen.getByTestId('timer-next'));
        expect(onClose).toHaveBeenCalled();
        expect(onFinished).not.toHaveBeenCalled();
    });

    it('runs boxing rounds too', () => {
        show('bag');
        expect(time()).toHaveTextContent('3:00');
        expect(screen.getByTestId('timer-place')).toHaveTextContent(/round/);
        expect(screen.getByTestId('timer-up-next')).toHaveTextContent(/nextRound/);
    });
});
