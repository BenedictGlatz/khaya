import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { playSound } from '@core/sound';
import { withPlanVersion } from '@core/training';
import type { TrainingSplit, Workout } from '@core/training';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import type { Training } from '../useTraining';
import TrainingOverview from './TrainingOverview';

jest.mock('@core/sound', () => ({ playSound: jest.fn() }));

const today = toLocalISODate(new Date());
const yesterday = toLocalISODate(addDays(new Date(), -1));
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const entry = { id: 'e', exerciseId: 'dips', sets: 3, reps: 8, drops: 0 };
const daily: TrainingSplit = {
    id: 's', name: 'Plan', createdAt: '', days: [
        { id: 'box', name: 'Boxing', exercises: [entry], weekdays: EVERY_DAY },
        { id: 'stretch', name: 'Stretching', exercises: [], weekdays: EVERY_DAY },
    ],
};
const resting: TrainingSplit = { ...daily, days: daily.days.map(day => ({ ...day, weekdays: [] })) };
const workout = (change: Partial<Workout> = {}): Workout =>
    ({ id: 'w', date: today, startedAt: `${today}T10:00:00.000Z`, endedAt: `${today}T11:00:00.000Z`, dayId: 'box', dayName: 'Boxing', exercises: [], ...change });

const show = async (split: TrainingSplit, given: Partial<Training> = {}) => {
    const training = {
        history: withPlanVersion([], split, '2026-01-01'), workouts: [], openWorkout: null, exerciseById: new Map(), level: null, focuses: {}, weekStartDay: 6,
        logDay: jest.fn(async () => true), removeWorkout: jest.fn(async () => true), ...given,
    } as unknown as Training;
    const calls = { onStart: jest.fn(), onContinue: jest.fn(), onOpenDay: jest.fn(), onOpenCalendar: jest.fn(), onOpenSets: jest.fn() };
    render(<ThemeProvider><TrainingOverview training={training} split={split} orWarn={change => change} {...calls} /></ThemeProvider>);
    await screen.findByTestId('training-tree');
    return { training, ...calls };
};
const press = (testID: string): Promise<void> => act(async () => { fireEvent.press(screen.getByTestId(testID)); });

beforeEach(() => { jest.mocked(playSound).mockClear(); });
afterEach(() => { setAlertPresenter(null); });

describe('TrainingOverview', () => {
    it('logs today\'s training with one tap, and yesterday\'s for its own day', async () => {
        const { training } = await show(daily);
        await press('tree-check-1');
        expect(training.logDay).toHaveBeenLastCalledWith(daily.days[0], undefined);
        expect(playSound).toHaveBeenLastCalledWith('done');
        // Of yesterday only the last training is left.
        await press('tree-check-0');
        expect(training.logDay).toHaveBeenLastCalledWith(daily.days[1], yesterday);
    });

    it('takes a ticked training back at once, one with sets only after a question', async () => {
        let asked: AlertRequest | undefined;
        setAlertPresenter(request => { asked = request; });
        const { training } = await show(daily, { workouts: [workout({ quick: true }), workout({ id: 'long', dayId: 'stretch' })] });
        await press('tree-check-1');
        expect(training.removeWorkout).toHaveBeenLastCalledWith('w');
        expect(playSound).toHaveBeenLastCalledWith('untick');
        await press('tree-check-2');
        expect(training.removeWorkout).toHaveBeenCalledTimes(1);
        await act(async () => { asked?.onConfirm?.(); });
        expect(training.removeWorkout).toHaveBeenLastCalledWith('long');
    });

    it('starts a training, and opens one without exercises instead', async () => {
        const { onStart, onOpenDay } = await show(daily);
        await press('tree-play-1');
        expect(onStart).toHaveBeenCalledWith(daily.days[0]);
        await press('tree-play-2');
        expect(onStart).toHaveBeenCalledTimes(1);
        expect(onOpenDay).toHaveBeenCalledWith(daily.days[1]);
    });

    it('asks on a rest day which training to do', async () => {
        const { onStart } = await show(resting);
        expect(screen.queryByTestId('train-anyway')).toBeNull();
        await press('tree-play-1');
        await press('train-anyway-1');
        expect(onStart).toHaveBeenCalledWith(resting.days[0]);
        expect(screen.queryByTestId('train-anyway')).toBeNull();
    });

    it('has a way back to a training under way that the tree has no button for', async () => {
        const openWorkout = workout({ endedAt: null });
        await show(daily, { openWorkout, workouts: [openWorkout] });
        expect(screen.queryByTestId('training-continue')).toBeNull();
        screen.unmount();
        const { onContinue } = await show(resting, { openWorkout, workouts: [openWorkout] });
        await press('training-continue');
        expect(onContinue).toHaveBeenCalled();
    });

    it('opens the calendar and the sets', async () => {
        const { onOpenCalendar, onOpenSets } = await show(daily);
        await press('training-week');
        await press('training-weekly-sets');
        expect(onOpenCalendar).toHaveBeenCalled();
        expect(onOpenSets).toHaveBeenCalled();
    });
});
