import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { deleteWorkout, loadTrainingSplits, loadWorkouts, recordPlanVersion, saveWorkout } from '@core/storage';
import { withPlanVersion } from '@core/training';
import type { TrainingSplit, Workout } from '@core/training';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import type { RootScreenProps } from '@navigation/types';
import { ThemeProvider } from '@theme/ThemeContext';
import TrainingCalendarScreen from './TrainingCalendarScreen';

// A Tuesday; the training days are Tuesdays.
const NOW = new Date(2026, 11, 22, 12, 0);
const split: TrainingSplit = {
    id: 's', name: 'Plan', createdAt: '2026-01-01', days: [
        { id: 'box', name: 'Boxing', exercises: [], weekdays: [2] },
        { id: 'stretch', name: 'Stretching', exercises: [], weekdays: [2] },
    ],
};
const workout = (date: string): Workout => ({
    id: `w ${date}`, date, startedAt: `${date}T10:00:00.000Z`, endedAt: `${date}T10:12:00.000Z`, dayId: 'box', dayName: 'Boxing',
    exercises: [{ id: 'e', exerciseId: 'heavyBag', name: 'Heavy bag', rest: 60, measure: 'rounds', sets: [{ kg: null, reps: 0, seconds: 180, at: 200 }] }],
});
const navigation = { goBack: jest.fn() };
const open = async () => {
    const props = { navigation, route: { key: 'c', name: 'TrainingCalendar' } } as unknown as RootScreenProps<'TrainingCalendar'>;
    render(<ThemeProvider><TrainingCalendarScreen {...props} /></ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
};
const press = (testID: string): Promise<void> => act(async () => { fireEvent.press(screen.getByTestId(testID)); });

describe('TrainingCalendarScreen', () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: NOW, doNotFake: ['setImmediate'] });
        jest.clearAllMocks();
        jest.mocked(loadTrainingSplits).mockResolvedValue([split]);
        jest.mocked(loadWorkouts).mockResolvedValue([workout('2026-11-24'), workout('2026-12-08')]);
        jest.mocked(recordPlanVersion).mockResolvedValue(withPlanVersion([], split, '2026-11-20'));
    });
    afterEach(() => {
        setAlertPresenter(null);
        jest.useRealTimers();
    });

    it('opens on today, and goes back to the month of the first training and no further', async () => {
        await open();
        expect(screen.getByTestId('calendar-2026-12-22').props.accessibilityState).toEqual({ selected: true });
        expect(screen.getByTestId('calendar-next').props.accessibilityState).toMatchObject({ disabled: true });
        await press('calendar-previous');
        expect(screen.getByTestId('calendar-2026-11-24')).toBeTruthy();
        expect(screen.getByTestId('calendar-previous').props.accessibilityState).toMatchObject({ disabled: true });
        await press('calendar-next');
        expect(screen.getByTestId('calendar-2026-12-22')).toBeTruthy();
    });

    it('logs a missed training for its own day', async () => {
        await open();
        await press('calendar-2026-12-08');
        await press('calendar-log-1');
        expect(saveWorkout).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-08', dayId: 'stretch', quick: true }));
    });

    it('shows the sets of what was done, and deletes it after a question', async () => {
        let asked: AlertRequest | undefined;
        setAlertPresenter(request => { asked = request; });
        await open();
        await press('calendar-2026-12-08');
        await press('calendar-unit-0');
        expect(within(screen.getByTestId('workout-log-sets')).getByText('Heavy bag')).toBeTruthy();
        await press('workout-log-delete');
        expect(deleteWorkout).not.toHaveBeenCalled();
        await act(async () => { asked?.onConfirm?.(); });
        expect(deleteWorkout).toHaveBeenCalledWith('w 2026-12-08');
    });
});
