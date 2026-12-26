import React from 'react';
import { act, fireEvent, render, waitFor, within } from '@testing-library/react-native';
import { deleteExercise, deleteWorkout, loadActiveSplitId, loadStoredExercises, loadTrainingSplits, loadUserProfile, loadWorkouts, saveActiveSplitId, saveExercise, saveMuscleFocuses, saveTrainingSplit, saveWorkout } from '@core/storage';
import type { UserProfile } from '@core/storage/types';
import { addDays, toLocalISODate } from '@core/utils/dates';
import { trainingStart } from '@core/training';
import type { TrainingSplit, Workout } from '@core/training';
import type { RootScreenProps } from '@navigation/types';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import { changeSettingInfo } from '@shared/useSettingInfo';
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
// The page with the bars, behind the tile with the body.
const openSets = async (dayId?: string) => {
    const page = open(dayId);
    fireEvent.press(await page.findByTestId('training-weekly-sets'));
    return page;
};
const lastSaved = () => jest.mocked(saveTrainingSplit).mock.lastCall?.[0];

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(loadTrainingSplits).mockResolvedValue([split]);
    jest.mocked(loadStoredExercises).mockResolvedValue([{ id: 'own-1', name: 'My fly', muscles: { chest: 1 } }]);
    jest.mocked(loadActiveSplitId).mockResolvedValue('s1');
});

describe('TrainingScreen', () => {
    it('opens the day Start asks for, and puts it on a weekday that another training has too (#481, #508)', async () => {
        const pull = { id: 'd2', name: 'Pull', exercises: [], weekdays: [1, 4] };
        jest.mocked(loadTrainingSplits).mockResolvedValue([{ ...split, days: [...split.days, pull] }]);
        const { findByTestId, getByTestId } = open('d1');
        expect((await findByTestId('day-name')).props.value).toBe('Push');
        expect(navigation.setParams).toHaveBeenCalledWith({ dayId: undefined });
        fireEvent.press(getByTestId('day-weekday-mon'));
        await waitFor(() => expect(lastSaved()?.days.map(day => day.weekdays)).toEqual([[1], [1, 4]]));
    });

    it('switches the plan to a rhythm, whose day form has rest days and a place instead of weekdays (#489)', async () => {
        const pull = { id: 'd2', name: 'Pull', exercises: [] };
        const { findByTestId } = open();
        const choice = await findByTestId('schedule-rhythm');
        await act(async () => { fireEvent.press(choice); });
        expect(lastSaved()).toMatchObject({ rhythm: true, days: [{ id: 'd1', restAfter: 1 }] });

        jest.mocked(loadTrainingSplits).mockResolvedValue([{ ...split, rhythm: true, days: [...split.days, pull] }]);
        const second = open('d1');
        await second.findByTestId('day-place-more');
        expect(second.queryByTestId('day-weekday-mon')).toBeNull();
        await act(async () => { fireEvent.press(second.getByTestId('day-place-more')); });
        expect(lastSaved()?.days.map(day => day.id)).toEqual(['d2', 'd1']);
        fireEvent.press(second.getByTestId('day-rest-after-more'));
        await waitFor(() => expect(lastSaved()?.days.find(day => day.id === 'd1')?.restAfter).toBe(1));
    });

    it('moves the rhythm to what is tapped as today (#496)', async () => {
        const today = toLocalISODate(new Date());
        const pull = { id: 'd2', name: 'Pull', exercises: [], restAfter: 1 };
        jest.mocked(loadTrainingSplits).mockResolvedValue([{ ...split, rhythm: true, rhythmFrom: { date: today, dayId: 'd1' }, days: [...split.days, pull] }]);
        const { findByTestId, getByTestId } = open();
        expect((await findByTestId('schedule-step-1')).props.accessibilityState).toEqual({ selected: true });
        await act(async () => { fireEvent.press(getByTestId('schedule-step-2')); });
        expect(lastSaved()?.rhythmFrom).toEqual({ date: today, dayId: 'd2' });
        await act(async () => { fireEvent.press(getByTestId('schedule-step-3')); });
        expect(lastSaved()?.rhythmFrom).toEqual({ date: toLocalISODate(addDays(new Date(), -1)), dayId: 'd2' });
    });

    it('lists the last three workouts, and all of them with their sets, where one is deleted (#486)', async () => {
        const workout = (day: number): Workout => ({
            id: `w${day}`, date: `2026-12-0${day}`, startedAt: `2026-12-0${day}T18:00:00.000Z`, endedAt: `2026-12-0${day}T18:45:00.000Z`, dayId: 'd1', dayName: `Push ${day}`,
            exercises: [{ id: 'e1', exerciseId: 'squat', name: 'Squat', rest: 180, sets: [{ kg: 80, reps: 8, at: 60 }] }],
        });
        jest.mocked(loadWorkouts).mockResolvedValue([1, 2, 3, 4].map(workout));
        let asked: AlertRequest | undefined;
        setAlertPresenter(request => { asked = request; });
        const { findByTestId, getByTestId, queryByTestId } = open();
        expect(within(await findByTestId('training-recent-1')).getByText('Push 4')).toBeTruthy();
        expect(queryByTestId('training-recent-4')).toBeNull();
        fireEvent.press(getByTestId('training-recent-2'));
        expect(within(await findByTestId('workout-log-2-sets')).getByText('Squat')).toBeTruthy();
        expect(getByTestId('workout-log-4')).toBeTruthy();
        fireEvent.press(getByTestId('workout-log-2-delete'));
        expect(deleteWorkout).not.toHaveBeenCalled();
        await act(async () => { asked?.onConfirm?.(); });
        expect(deleteWorkout).toHaveBeenCalledWith('w3');
        setAlertPresenter(null);
        jest.mocked(loadWorkouts).mockResolvedValue([]);
    });

    it('starts with an empty plan and makes it the active one', async () => {
        jest.mocked(loadTrainingSplits).mockResolvedValue([]);
        const { findByTestId } = open();
        const start = await findByTestId('training-new-plan');
        await act(async () => { fireEvent.press(start); });
        expect(lastSaved()?.days).toEqual([]);
        expect(saveActiveSplitId).toHaveBeenCalledWith(lastSaved()?.id);
    });

    it('adds a plan with the plus of the plans and asks for its name', async () => {
        const { findByTestId, getByTestId } = open();
        fireEvent.press(await findByTestId('training-plans'));
        jest.mocked(saveTrainingSplit).mockImplementationOnce(async added => {
            jest.mocked(loadTrainingSplits).mockResolvedValue([split, added]);
            return true;
        });
        await act(async () => { fireEvent.press(getByTestId('split-new')); });
        fireEvent.changeText(getByTestId('split-name'), 'Push pull');
        await act(async () => { fireEvent.press(getByTestId('split-name-save')); });
        expect(lastSaved()).toMatchObject({ name: 'Push pull', days: [] });
    });

    it('lists the exercises by group, and those of one group by muscle', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('training-exercises'));
        expect(within(getByTestId('exercise-section-shoulders')).getByTestId('exercise-lateralRaises')).toBeTruthy();
        expect(getByTestId('exercise-section-other')).toBeTruthy();
        fireEvent.press(getByTestId('exercise-filter-shoulders'));
        expect(queryByTestId('exercise-section-shoulders')).toBeNull();
        expect(within(getByTestId('exercise-section-rearDelts')).getByTestId('exercise-cableFacepull')).toBeTruthy();
        expect(within(getByTestId('exercise-section-sideDelts')).getByTestId('exercise-lateralRaises')).toBeTruthy();
    });

    it('names who the best range is by only with studies switched on', async () => {
        const { findByTestId, getByTestId, queryByTestId } = await openSets();
        await findByTestId('weekly-sets');
        expect(queryByTestId('best-range-source')).toBeNull();
        await act(() => changeSettingInfo({ studies: true }));
        // Without the experience the range is the study's, not Nippard's for a level; the minimum is his.
        expect(getByTestId('best-range-source')).toHaveTextContent(/Baz-Valle et al. 2022$/);
        expect(getByTestId('best-range-source')).not.toHaveTextContent(/Nippard/);
        expect(getByTestId('minimum-source')).toHaveTextContent(/Jeff Nippard 2024$/);
        await act(() => changeSettingInfo({ studies: false }));
    });

    it('names one source for the range of each level', async () => {
        await act(() => changeSettingInfo({ studies: true }));
        const sourceAfter = async (years: number): Promise<RegExp> => {
            jest.mocked(loadUserProfile).mockResolvedValue({ settings: { trainingSince: trainingStart(years, new Date()) } } as unknown as UserProfile);
            const { findByTestId, unmount } = await openSets();
            const source = await findByTestId('best-range-source');
            const isStudy = within(source).queryByText(/Baz-Valle/) !== null;
            expect(within(source).getAllByRole('link')).toHaveLength(1);
            unmount();
            return isStudy ? /Baz-Valle/ : /Nippard/;
        };
        expect(await sourceAfter(2)).toEqual(/Nippard/);
        expect(await sourceAfter(6)).toEqual(/Baz-Valle/);
        jest.mocked(loadUserProfile).mockResolvedValue(null);
        await act(() => changeSettingInfo({ studies: false }));
    });

    it('explains line, frame and shares only while the hints are on', async () => {
        const notes = ['minimum-note', 'best-range-note', 'shares-note'];
        const { findByTestId, getByTestId, queryByTestId } = await openSets();
        await findByTestId('weekly-sets');
        for (const note of notes) expect(getByTestId(note)).toBeTruthy();
        await act(() => changeSettingInfo({ hints: false }));
        for (const note of notes) expect(queryByTestId(note)).toBeNull();
        // The way to the profile is no explanation, so it stays.
        expect(getByTestId('best-range-profile')).toBeTruthy();
        await act(() => changeSettingInfo({ hints: true }));
    });

    it('fits the range to the experience, and asks for it while it is missing', async () => {
        const first = await openSets();
        expect(await first.findByTestId('best-range-profile')).toBeTruthy();
        first.unmount();
        jest.mocked(loadUserProfile).mockResolvedValue({ settings: { trainingSince: trainingStart(2, new Date()) } } as unknown as UserProfile);
        const { findByTestId, queryByTestId } = await openSets();
        expect(await findByTestId('best-range-note')).toHaveTextContent(/WeeklySetsCard:intermediate/);
        expect(queryByTestId('best-range-profile')).toBeNull();
        jest.mocked(loadUserProfile).mockResolvedValue(null);
    });

    it('marks a weak point, and for the legs a single muscle', async () => {
        const { findByTestId, getByTestId, queryByTestId } = await openSets();
        fireEvent.press(await findByTestId('weekly-sets-chest'));
        await act(async () => { fireEvent.press(getByTestId('focus-weak')); });
        expect(saveMuscleFocuses).toHaveBeenCalledWith({ chest: 'weak' });
        expect(queryByTestId('weekly-sets-legs')).toBeNull();
        fireEvent.press(getByTestId('weekly-sets-quads'));
        await act(async () => { fireEvent.press(getByTestId('focus-strong')); });
        expect(saveMuscleFocuses).toHaveBeenLastCalledWith(expect.objectContaining({ quads: 'strong' }));
    });

    it('points out a muscle below the minimum', async () => {
        const { findByTestId, getByTestId, queryByTestId } = await openSets();
        expect(await findByTestId('weekly-sets-abs-warning')).toBeTruthy();
        expect(getByTestId('weekly-sets-abs-minimum')).toBeTruthy();
        expect(queryByTestId('weekly-sets-chest-warning')).toBeNull();
    });

    it('asks for nothing at the optional muscles', async () => {
        const { findByTestId, queryByTestId } = await openSets();
        for (const part of ['forearms', 'otherLegs']) {
            expect(await findByTestId(`weekly-sets-${part}`)).toBeTruthy();
            for (const limit of ['range', 'minimum', 'warning']) expect(queryByTestId(`weekly-sets-${part}-${limit}`)).toBeNull();
            fireEvent.press(await findByTestId(`weekly-sets-${part}`));
            expect(queryByTestId('focus-weak')).toBeNull();
        }
    });

    it('shows the week\'s sets by group, the muscles on a tap', async () => {
        const { findByTestId, getByTestId, queryByTestId } = await openSets();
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
        fireEvent(getByTestId('planned-own-1'), 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } });
        fireEvent.press(getByTestId('day-add-exercise'));
        fireEvent.press(getByTestId('exercise-list-sport-cardio'));
        fireEvent.press(getByTestId('exercise-cardio'));
        // Tapped once too often, it is taken out again.
        fireEvent.press(getByTestId('exercise-cardio'));
        expect(getByTestId('picked-cardio')).toHaveTextContent('2 ×');
        fireEvent.press(getByTestId('remove-cardio'));
        expect(getByTestId('picked-cardio')).toHaveTextContent('1 ×');
        fireEvent.press(getByTestId('exercise-picker-done'));
        await waitFor(() => expect(lastSaved()?.days[0]?.exercises).toEqual([
            { id: 'e2', exerciseId: 'own-1', sets: 3, reps: 12, drops: 0 },
            split.days[0]?.exercises[0],
            expect.objectContaining({ exerciseId: 'cardio', sets: 1, seconds: 1200 }),
        ]));
    });

    it('starts a day with its exercises and rests, the suggested one or its own', async () => {
        const { findByTestId, getByTestId, queryByTestId } = open();
        fireEvent.press(await findByTestId('training-day-1'));
        fireEvent.press(getByTestId('planned-own-1'));
        expect(getByTestId('planned-rest')).toHaveTextContent('2:00');
        expect(getByTestId('planned-rest-suggested')).toBeTruthy();
        fireEvent.press(getByTestId('planned-rest-less'));
        expect(queryByTestId('planned-rest-suggested')).toBeNull();
        await act(async () => { fireEvent.press(getByTestId('day-start')); });
        const started = jest.mocked(saveWorkout).mock.lastCall?.[0];
        expect(started).toMatchObject({ dayId: 'd1', dayName: 'Push', endedAt: null });
        expect(started?.exercises.map(({ name, rest, sets }) => [name, rest, sets.length])).toEqual([[expect.any(String), 180, 5], ['My fly', 90, 2]]);
    });

    it('stores only the shares of a changed library exercise, so its name stays translated', async () => {
        const { getByTestId, findByTestId } = open();
        fireEvent.press(await findByTestId('training-exercises'));
        fireEvent.changeText(getByTestId('exercise-search'), 'legpress');
        fireEvent.press(getByTestId('exercise-legpress'));
        fireEvent.press(getByTestId('share-quads-less'));
        await waitFor(() => expect(saveExercise).toHaveBeenCalled());
        expect(getByTestId('exercise-form')).toBeTruthy();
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
