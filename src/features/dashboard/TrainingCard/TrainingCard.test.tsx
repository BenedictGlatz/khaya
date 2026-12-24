import React from 'react';
import type { ReactElement } from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { loadTrainingSplits, loadWorkouts } from '@core/storage';
import type { TrainingSplit, Workout } from '@core/training';
import { TrainingTile } from '@features/dashboard/CompactCards';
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
const open = (part: ReactElement) => render(<ThemeProvider>{part}</ThemeProvider>);

beforeEach(() => {
    mockNavigate.mockClear();
    jest.mocked(loadTrainingSplits).mockResolvedValue([split]);
    jest.mocked(loadWorkouts).mockResolvedValue([]);
});

describe('today\'s training on Start', () => {
    it('opens the training of the weekday, from the card and the tile', async () => {
        const card = open(<TrainingCard today={MONDAY} />);
        expect(await card.findByText('Push')).toBeTruthy();
        fireEvent.press(card.getByTestId('training-card-open'));
        expect(mockNavigate).toHaveBeenLastCalledWith('Training', { dayId: 'push' });
        mockNavigate.mockClear();
        const tile = open(<TrainingTile today={MONDAY} />);
        expect(await tile.findByText('Push')).toBeTruthy();
        fireEvent.press(tile.getByTestId('training-tile'));
        expect(mockNavigate).toHaveBeenLastCalledWith('Training', { dayId: 'push' });
    });

    it('names the next training on a rest day, without a button', async () => {
        const { findByText, queryByTestId } = open(<TrainingCard today="2026-12-22" />);
        expect(await findByText('TrainingCard:restDay')).toBeTruthy();
        expect(queryByTestId('training-card-open')).toBeNull();
    });

    it('goes on with the workout under way', async () => {
        const workout: Workout = { id: 'w', date: MONDAY, startedAt: new Date().toISOString(), endedAt: null, dayId: 'push', dayName: 'Push', exercises: [] };
        jest.mocked(loadWorkouts).mockResolvedValue([workout]);
        const { findByText, getByTestId } = open(<TrainingCard today={MONDAY} />);
        expect(await findByText('TrainingCard:underWay')).toBeTruthy();
        fireEvent.press(getByTestId('training-card-open'));
        expect(mockNavigate).toHaveBeenLastCalledWith('Workout');
    });
});
