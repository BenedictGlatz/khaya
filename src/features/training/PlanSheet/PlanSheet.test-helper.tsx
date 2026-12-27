// The sheet over a storage of its own, for its tests.
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { deleteTrainingSplit, loadActiveSplitId, loadStoredExercises, loadTrainingSplits, saveActiveSplitId, saveExercise, saveTrainingSplit } from '@core/storage';
import type { StoredExercise, TrainingDay, TrainingSplit } from '@core/training';
import { toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import { useTraining } from '../useTraining';
import PlanSheet from './PlanSheet';
import type { PlanPlace } from './PlanSheet';


export const day = (id: string, more: Partial<TrainingDay> = {}): TrainingDay => ({ id, name: id, exercises: [], ...more });
export const weekly: TrainingSplit = {
    id: 's1', name: 'My split', createdAt: '2026-12-01', days: [
        day('Push', { weekdays: [1], exercises: [{ id: 'e1', exerciseId: 'bbBenchpress1ct', sets: 3, reps: 8, drops: 2 }, { id: 'e2', exerciseId: 'dips', sets: 2, reps: 10, drops: 0 }] }),
        day('Pull', { weekdays: [1, 4] }),
    ],
};
export const other: TrainingSplit = { id: 's2', name: 'Other', createdAt: '2026-12-02', days: [] };
export const rhythm: TrainingSplit = {
    ...weekly, rhythm: true, rhythmFrom: { date: toLocalISODate(new Date()), dayId: 'Push' },
    days: [day('Push'), day('Pull', { restAfter: 1 }), day('Legs')],
};

// A storage that keeps what is saved, as the sheet works from what it reads back; `intro` is how far the introduction is.
export const device: { splits: TrainingSplit[]; own: StoredExercise[]; intro: string | null } = { splits: [], own: [], intro: 'over' };
export const plan = (): TrainingSplit | undefined => device.splits.find(({ id }) => id === 's1');
export const names = (): string[] | undefined => plan()?.days.map(({ name }) => name);

export const onStart = jest.fn();
export const onClose = jest.fn();
const Sheet = ({ from }: { from: PlanPlace }) => {
    const training = useTraining();
    const [place, setPlace] = useState(from);
    return <PlanSheet visible place={place} onPlace={setPlace} training={training} orWarn={change => change} onStart={onStart} onClose={onClose} />;
};
export const show = async (stored: TrainingSplit[], from: PlanPlace) => {
    device.splits = stored;
    render(<ThemeProvider><Sheet from={from} /></ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
};
export const press = (testID: string): Promise<void> => act(async () => { fireEvent.press(screen.getByTestId(testID)); });
export const title = () => screen.getByTestId('plan-title');

/** Empties the storage before each test. */
export const resetStore = (): void => {
    jest.clearAllMocks();
    device.intro = 'over';
    jest.mocked(AsyncStorage.getItem).mockImplementation(async key => (key === 'training_plan_intro' ? device.intro : null));
    jest.mocked(AsyncStorage.setItem).mockImplementation(async (key, value) => { if (key === 'training_plan_intro') device.intro = value; });
    device.own = [];
    let active = 's1';
    jest.mocked(loadTrainingSplits).mockImplementation(async () => device.splits);
    jest.mocked(loadStoredExercises).mockImplementation(async () => device.own);
    jest.mocked(loadActiveSplitId).mockImplementation(async () => active);
    jest.mocked(saveActiveSplitId).mockImplementation(async id => { active = id ?? ''; return true; });
    jest.mocked(saveExercise).mockImplementation(async exercise => { device.own = [...device.own, exercise]; return true; });
    jest.mocked(saveTrainingSplit).mockImplementation(async saved => {
        device.splits = device.splits.some(({ id }) => id === saved.id) ? device.splits.map(split => (split.id === saved.id ? saved : split)) : [...device.splits, saved];
        return true;
    });
    jest.mocked(deleteTrainingSplit).mockImplementation(async id => { device.splits = device.splits.filter(split => split.id !== id); return true; });
};
