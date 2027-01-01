import React from 'react';
import type { ReactElement } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { deleteWorkout, loadTrainingSplits, loadWorkouts, saveIllDay, saveWorkout } from '@core/storage';
import type { TrainingSplit, Workout } from '@core/training';
import { TrainingTile } from '@features/dashboard/CompactCards';
import type { TodaysActivity } from '@shared/useGoalProfile';
import { ThemeProvider } from '@theme/ThemeContext';
import TrainingCard from './TrainingCard';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: mockNavigate }),
    useFocusEffect: (load: () => void) => jest.requireActual<typeof React>('react').useEffect(load, [load]),
}));

const MONDAY = '2026-12-21';
const split: TrainingSplit = { id: 's1', name: 'Mine', createdAt: '', days: [{ id: 'push', name: 'Push', exercises: [], weekdays: [1] }] };
const props = { today: MONDAY, activity: null, onLogged: jest.fn() };
const open = (part: ReactElement) => render(<ThemeProvider>{part}</ThemeProvider>);

beforeEach(() => {
    mockNavigate.mockClear();
    jest.mocked(loadTrainingSplits).mockResolvedValue([split]);
    jest.mocked(loadWorkouts).mockResolvedValue([]);
});

describe('today\'s training on Start', () => {
    const planned: TrainingSplit = { ...split, days: [{ id: 'push', name: 'Push', weekdays: [1], exercises: [{ id: 'e', exerciseId: 'pushups', sets: 1, reps: 9, drops: 0 }] }] };

    it('starts with the play button of the tile and the button of the card, once for two quick taps', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([planned]);
        jest.mocked(saveWorkout).mockClear();
        const tile = open(<TrainingTile {...props} />);
        const play = await tile.findByTestId('training-tile-play');
        fireEvent.press(play);
        fireEvent.press(play);
        await waitFor(() => expect(mockNavigate).toHaveBeenLastCalledWith('Workout'));
        expect(saveWorkout).toHaveBeenCalledTimes(1);
        expect(saveWorkout).toHaveBeenCalledWith(expect.objectContaining({ dayId: 'push', endedAt: null }));
        tile.unmount();

        mockNavigate.mockClear();
        const card = open(<TrainingCard {...props} />);
        fireEvent.press(await card.findByTestId('training-card-open'));
        await waitFor(() => expect(mockNavigate).toHaveBeenLastCalledWith('Workout'));
    });

    it('stays on Start when the workout could not be saved', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([planned]);
        jest.mocked(saveWorkout).mockResolvedValueOnce(false);
        props.onLogged.mockClear();
        const { findByTestId } = open(<TrainingTile {...props} />);
        fireEvent.press(await findByTestId('training-tile-play'));
        await waitFor(() => expect(props.onLogged).toHaveBeenCalled());
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('opens the Training tab with a tap on the tile or the card', async () => {
        const tile = open(<TrainingTile {...props} />);
        await tile.findByText('Push');
        fireEvent.press(tile.getByTestId('training-tile'));
        expect(mockNavigate).toHaveBeenLastCalledWith('Training');
        mockNavigate.mockClear();
        const card = open(<TrainingCard {...props} />);
        await card.findByText('Push');
        fireEvent.press(card.getByTestId('training-card-tab'));
        expect(mockNavigate).toHaveBeenLastCalledWith('Training');
    });

    it('opens a training without exercises to add some, and the tile has nothing to start', async () => {
        const card = open(<TrainingCard {...props} />);
        expect(await card.findByText('Push')).toBeTruthy();
        fireEvent.press(card.getByTestId('training-card-open'));
        expect(mockNavigate).toHaveBeenLastCalledWith('Training', { dayId: 'push' });
        mockNavigate.mockClear();
        const tile = open(<TrainingTile {...props} />);
        expect(await tile.findByText('Push')).toBeTruthy();
        expect(tile.queryByTestId('training-tile-play')).toBeNull();
    });

    it('is logged as done with one tap, and that is taken back (#500)', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([planned]);
        const { findByTestId } = open(<TrainingCard {...props} />);
        const doneButton = await findByTestId('training-card-done');
        const logged: Workout = { id: 'w', date: MONDAY, startedAt: '', endedAt: '', quick: true, dayId: 'push', dayName: 'Push', exercises: [] };
        jest.mocked(loadWorkouts).mockResolvedValueOnce([]).mockResolvedValue([logged]);
        fireEvent.press(doneButton);
        const undoButton = await findByTestId('training-card-undo');
        expect(saveWorkout).toHaveBeenCalledWith(expect.objectContaining({ dayId: 'push', quick: true }));
        expect(props.onLogged).toHaveBeenCalled();
        jest.mocked(loadWorkouts).mockResolvedValue([]);
        fireEvent.press(undoButton);
        expect(await findByTestId('training-card-done')).toBeTruthy();
        expect(deleteWorkout).toHaveBeenCalledWith('w');
    });

    it('is left out, or trained on a rest day, by the kind of day (#500)', async () => {
        const hours = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };
        const activity: TodaysActivity = { hours, type: 'training', chosenType: null, changed: false, calorieChange: 0, setType: jest.fn(), setHours: jest.fn(), reset: jest.fn() };
        const card = open(<TrainingCard {...props} activity={activity} />);
        fireEvent.press(await card.findByTestId('training-card-skip'));
        expect(activity.setType).toHaveBeenLastCalledWith('rest');
        card.rerender(<ThemeProvider><TrainingCard {...props} activity={{ ...activity, type: 'rest', chosenType: 'rest' }} /></ThemeProvider>);
        expect(card.getByText('TrainingCard:skippedAsRest')).toBeTruthy();
        fireEvent.press(card.getByTestId('training-card-train'));
        expect(activity.setType).toHaveBeenLastCalledWith(null);

        const tile = open(<TrainingTile {...props} today="2026-12-22" activity={{ ...activity, type: 'rest' }} />);
        expect(await tile.findByText('TrainingCard:restDay')).toBeTruthy();
        fireEvent(tile.getByTestId('training-tile'), 'longPress');
        fireEvent.press(await tile.findByTestId('training-card-train'));
        expect(activity.setType).toHaveBeenLastCalledWith('training');
    });

    it('leaves the training out on a day the user is ill, and takes that back (#577)', async () => {
        const hours = { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 };
        const activity: TodaysActivity = { hours, type: null, chosenType: null, changed: false, calorieChange: 0, setType: jest.fn(), setHours: jest.fn(), reset: jest.fn() };
        const card = open(<TrainingCard {...props} activity={activity} />);
        fireEvent.press(await card.findByTestId('training-card-ill'));
        expect(saveIllDay).toHaveBeenLastCalledWith(MONDAY, true);
        expect(activity.setType).toHaveBeenLastCalledWith('rest');
        card.rerender(<ThemeProvider><TrainingCard {...props} activity={{ ...activity, chosenType: 'rest' }} /></ThemeProvider>);
        expect(card.getByText('TrainingCard:illNote')).toBeTruthy();
        fireEvent.press(card.getByTestId('training-card-train'));
        expect(saveIllDay).toHaveBeenLastCalledWith(MONDAY, false);
        expect(activity.setType).toHaveBeenLastCalledWith(null);
    });

    it('names the next training on a rest day, without a button', async () => {
        const { findByText, queryByTestId } = open(<TrainingCard {...props} today="2026-12-22" />);
        expect(await findByText('TrainingCard:restDay')).toBeTruthy();
        expect(queryByTestId('training-card-open')).toBeNull();
    });

    it('goes on with the workout under way', async () => {
        const workout: Workout = { id: 'w', date: MONDAY, startedAt: new Date().toISOString(), endedAt: null, dayId: 'push', dayName: 'Push', exercises: [] };
        jest.mocked(loadWorkouts).mockResolvedValue([workout]);
        const { findByText, getByTestId } = open(<TrainingCard {...props} />);
        expect(await findByText('TrainingCard:underWay')).toBeTruthy();
        fireEvent.press(getByTestId('training-card-open'));
        expect(mockNavigate).toHaveBeenLastCalledWith('Workout');
    });
});
