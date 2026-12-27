import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { loadActiveSplitId, loadStoredExercises, loadTrainingSplits, saveActiveSplitId, saveTrainingSplit, saveWorkout } from '@core/storage';
import type { TrainingSplit } from '@core/training';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import TrainingScreen from './TrainingScreen';

const split: TrainingSplit = {
    id: 's1', name: 'My split', createdAt: '2026-12-01', days: [
        { id: 'd1', name: 'Push', exercises: [
            { id: 'e1', exerciseId: 'bbBenchpress1ct', sets: 3, reps: 8, drops: 2 },
            { id: 'e2', exerciseId: 'own-1', sets: 2, reps: 10, drops: 0 },
        ] },
    ],
};
const navigation = { navigate: jest.fn(), setParams: jest.fn() };
const open = (dayId?: string) => {
    const props = { navigation, route: { key: 'Training', name: 'Training', params: { dayId } } } as unknown as RootScreenProps<'Training'>;
    return render(<ThemeProvider><TrainingScreen {...props} /></ThemeProvider>);
};
const lastSaved = () => jest.mocked(saveTrainingSplit).mock.lastCall?.[0];

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(loadTrainingSplits).mockResolvedValue([split]);
    jest.mocked(loadStoredExercises).mockResolvedValue([{ id: 'own-1', name: 'My fly', muscles: { chest: 1 } }]);
    jest.mocked(loadActiveSplitId).mockResolvedValue('s1');
});

describe('TrainingScreen', () => {
    it('opens the training Start asks for (#481)', async () => {
        const pull = { id: 'd2', name: 'Pull', exercises: [] };
        jest.mocked(loadTrainingSplits).mockResolvedValue([{ ...split, days: [...split.days, pull] }]);
        const { findByTestId } = open('d2');
        expect(await findByTestId('plan-title')).toHaveTextContent('Pull');
        expect(navigation.setParams).toHaveBeenCalledWith({ dayId: undefined });
    });

    it('starts with an empty plan and makes it the active one', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([]);
        const { findByTestId } = open();
        const start = await findByTestId('training-new-plan');
        await act(async () => { fireEvent.press(start); });
        expect(lastSaved()?.days).toEqual([]);
        expect(saveActiveSplitId).toHaveBeenCalledWith(lastSaved()?.id);
    });

    it('opens the plans from the name of the plan (#511)', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('training-plans'));
        expect(getByTestId('plan-1')).toBeTruthy();
    });

    it('makes the first training of an empty plan and opens it', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([{ ...split, days: [] }]);
        jest.mocked(saveTrainingSplit).mockImplementationOnce(async saved => {
            jest.mocked(loadTrainingSplits).mockResolvedValue([saved]);
            return true;
        });
        const { findByTestId, getByTestId } = open();
        const add = await findByTestId('training-add-day');
        await act(async () => { fireEvent.press(add); });
        // The sheet asks for its day first.
        await act(async () => { fireEvent.press(getByTestId('weekday-mon')); });
        expect(lastSaved()?.days).toEqual([expect.objectContaining({ exercises: [] })]);
        expect(getByTestId('day-add-exercise')).toBeTruthy();
    });

    it('opens the weekly sets from the figure (#513)', async () => {
        const { findByTestId } = open();
        fireEvent.press(await findByTestId('training-weekly-sets'));
        expect(navigation.navigate).toHaveBeenCalledWith('WeeklySets');
    });

    it('starts a training with its exercises and rests', async () => {
        const { findByTestId, getByTestId } = open('d1');
        await findByTestId('planned-own-1');
        fireEvent.press(getByTestId('day-more'));
        await act(async () => { fireEvent.press(getByTestId('day-more-start')); });
        const started = jest.mocked(saveWorkout).mock.lastCall?.[0];
        expect(started).toMatchObject({ dayId: 'd1', dayName: 'Push', endedAt: null });
        expect(started?.exercises.map(({ name, rest, sets }) => [name, rest, sets.length])).toEqual([[expect.any(String), 180, 5], ['My fly', 120, 2]]);
        expect(navigation.navigate).toHaveBeenCalledWith('Workout');
    });
});
