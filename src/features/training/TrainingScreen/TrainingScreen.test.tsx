import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { deleteExercise, loadActiveSplitId, loadStoredExercises, loadTrainingSplits, saveActiveSplitId, saveExercise, saveTrainingSplit } from '@core/storage';
import type { TrainingSplit } from '@core/training';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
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
const open = () => render(<ThemeProvider><TrainingScreen /></ThemeProvider>);
const lastSaved = () => jest.mocked(saveTrainingSplit).mock.lastCall?.[0];

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(loadTrainingSplits).mockResolvedValue([split]);
    jest.mocked(loadStoredExercises).mockResolvedValue([{ id: 'own-1', name: 'My fly', muscles: { chest: 1 } }]);
    jest.mocked(loadActiveSplitId).mockResolvedValue('s1');
});

describe('TrainingScreen', () => {
    it('starts a plan from a template and makes it the active one', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([]);
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('training-new-plan'));
        await act(async () => { fireEvent.press(getByTestId('split-new-hybrid4')); });
        expect(lastSaved()?.days).toHaveLength(4);
        expect(saveActiveSplitId).toHaveBeenCalledWith(lastSaved()?.id);
    });

    it('shows the week\'s sets by group, the muscles on a tap', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        expect(await findByTestId('weekly-sets-chest-count')).toHaveTextContent('5 + 2');
        expect(getByTestId('weekly-sets-abs-count')).toHaveTextContent('0.6 + 0.4');
        expect(queryByTestId('weekly-sets-muscle-frontDelts')).toBeNull();
        fireEvent.press(getByTestId('weekly-sets-shoulders'));
        expect(getByTestId('weekly-sets-muscle-frontDelts')).toBeTruthy();
    });

    it('changes the sets and reps of a day, adds an exercise and reorders', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('training-day-1'));
        fireEvent.press(getByTestId('planned-own-1'));
        fireEvent.press(getByTestId('planned-sets-more'));
        fireEvent.changeText(getByTestId('planned-reps'), '12');
        fireEvent.press(getByTestId('planned-up'));
        fireEvent.press(getByTestId('day-add-exercise'));
        fireEvent.press(getByTestId('exercise-cardio'));
        expect(getByTestId('picked-cardio')).toBeTruthy();
        fireEvent.press(getByTestId('exercise-picker-done'));
        await act(async () => { fireEvent.press(getByTestId('day-save')); });
        expect(lastSaved()?.days[0]?.exercises).toEqual([
            { id: 'e2', exerciseId: 'own-1', sets: 3, reps: 12, drops: 0 },
            split.days[0]?.exercises[0],
            expect.objectContaining({ exerciseId: 'cardio', sets: 0 }),
        ]);
    });

    it('stores only the shares of a changed library exercise, so its name stays translated', async () => {
        const { getByTestId, findByTestId } = open();
        fireEvent.press(await findByTestId('training-exercises'));
        fireEvent.changeText(getByTestId('exercise-search'), 'legpress');
        fireEvent.press(getByTestId('exercise-legpress'));
        fireEvent.press(getByTestId('share-quads-less'));
        await act(async () => { fireEvent.press(getByTestId('exercise-save')); });
        const saved = jest.mocked(saveExercise).mock.lastCall?.[0];
        expect(saved).toMatchObject({ id: 'legpress', muscles: { quads: 0.9, glutes: 1 } });
        expect(saved).not.toHaveProperty('name');
    });

    it('asks before deleting an own exercise, and takes it out of the plans', async () => {
        const asked: AlertRequest[] = [];
        setAlertPresenter(request => { asked.push(request); });
        const { getByTestId, findByTestId } = open();
        fireEvent.press(await findByTestId('training-exercises'));
        fireEvent.press(getByTestId('exercise-own-1'));
        fireEvent.press(getByTestId('exercise-remove'));
        expect(deleteExercise).not.toHaveBeenCalled();
        await act(async () => { asked[0]?.onConfirm?.(); });
        await waitFor(() => expect(deleteExercise).toHaveBeenCalledWith('own-1'));
        expect(lastSaved()?.days[0]?.exercises.map(exercise => exercise.id)).toEqual(['e1']);
        setAlertPresenter(null);
    });
});
