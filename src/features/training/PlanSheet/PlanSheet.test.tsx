import React, { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { deleteTrainingSplit, loadActiveSplitId, loadStoredExercises, loadTrainingSplits, saveActiveSplitId, saveExercise, saveTrainingSplit } from '@core/storage';
import type { StoredExercise, TrainingDay, TrainingSplit } from '@core/training';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import { toLocalISODate } from '@core/utils/dates';
import { ThemeProvider } from '@theme/ThemeContext';
import { useTraining } from '../useTraining';
import PlanSheet from './PlanSheet';
import type { PlanPlace } from './PlanSheet';

const day = (id: string, more: Partial<TrainingDay> = {}): TrainingDay => ({ id, name: id, exercises: [], ...more });
const weekly: TrainingSplit = {
    id: 's1', name: 'My split', createdAt: '2026-12-01', days: [
        day('Push', { weekdays: [1], exercises: [{ id: 'e1', exerciseId: 'bbBenchpress1ct', sets: 3, reps: 8, drops: 2 }, { id: 'e2', exerciseId: 'dips', sets: 2, reps: 10, drops: 0 }] }),
        day('Pull', { weekdays: [1, 4] }),
    ],
};
const other: TrainingSplit = { id: 's2', name: 'Other', createdAt: '2026-12-02', days: [] };
const rhythm: TrainingSplit = {
    ...weekly, rhythm: true, rhythmFrom: { date: toLocalISODate(new Date()), dayId: 'Push' },
    days: [day('Push'), day('Pull', { restAfter: 1 }), day('Legs')],
};

// A storage that keeps what is saved, as the sheet works from what it reads back.
let splits: TrainingSplit[];
let own: StoredExercise[];
const plan = (): TrainingSplit | undefined => splits.find(({ id }) => id === 's1');
const names = (): string[] | undefined => plan()?.days.map(({ name }) => name);

const onStart = jest.fn();
const onClose = jest.fn();
const Sheet = ({ from }: { from: PlanPlace }) => {
    const training = useTraining();
    const [place, setPlace] = useState(from);
    return <PlanSheet visible place={place} onPlace={setPlace} training={training} orWarn={change => change} onStart={onStart} onClose={onClose} />;
};
const show = async (stored: TrainingSplit[], from: PlanPlace) => {
    splits = stored;
    render(<ThemeProvider><Sheet from={from} /></ThemeProvider>);
    await act(async () => { await Promise.resolve(); });
};
const press = (testID: string): Promise<void> => act(async () => { fireEvent.press(screen.getByTestId(testID)); });
const title = () => screen.getByTestId('plan-title');

beforeEach(() => {
    jest.clearAllMocks();
    own = [];
    let active = 's1';
    jest.mocked(loadTrainingSplits).mockImplementation(async () => splits);
    jest.mocked(loadStoredExercises).mockImplementation(async () => own);
    jest.mocked(loadActiveSplitId).mockImplementation(async () => active);
    jest.mocked(saveActiveSplitId).mockImplementation(async id => { active = id ?? ''; return true; });
    jest.mocked(saveExercise).mockImplementation(async exercise => { own = [...own, exercise]; return true; });
    jest.mocked(saveTrainingSplit).mockImplementation(async saved => {
        splits = splits.some(({ id }) => id === saved.id) ? splits.map(split => (split.id === saved.id ? saved : split)) : [...splits, saved];
        return true;
    });
    jest.mocked(deleteTrainingSplit).mockImplementation(async id => { splits = splits.filter(split => split.id !== id); return true; });
});
afterEach(() => setAlertPresenter(null));

describe('the tab "Plan"', () => {
    it('chooses, copies and renames a plan', async () => {
        await show([weekly, other], { step: 'plan' });
        expect(screen.getByTestId('plan-1').props['aria-checked'] ?? screen.getByTestId('plan-1').props.accessibilityState?.checked).toBe(true);
        await press('plan-more-1');
        await press('plan-more-1-copy');
        expect(splits).toHaveLength(3);
        // Its name can be typed at once, and is kept also without "Save".
        fireEvent.changeText(screen.getByTestId('plan-name'), 'Holiday');
        await press('plan-weekdays');
        expect(splits[2]?.name).toBe('Holiday');
        expect(plan()?.name).toBe('My split');
        await press('plan-tab-plan');
        // The copy is not taken into use.
        expect(saveActiveSplitId).not.toHaveBeenCalled();
        await press('plan-more-2');
        await press('plan-more-2-rename');
        fireEvent.changeText(screen.getByTestId('plan-name'), ' Upper ');
        await press('plan-name-save');
        expect(splits[1]?.name).toBe('Upper');
        await press('plan-2');
        expect(saveActiveSplitId).toHaveBeenLastCalledWith('s2');
    });

    it('makes a new plan whose name can be typed at once, and deletes one after a question', async () => {
        let asked: AlertRequest | undefined;
        setAlertPresenter(request => { asked = request; });
        await show([weekly], { step: 'plan' });
        await press('plan-new');
        fireEvent.changeText(screen.getByTestId('plan-name'), 'Push pull');
        await press('plan-name-save');
        expect(splits[1]).toMatchObject({ name: 'Push pull', days: [] });
        await press('plan-more-1');
        await press('plan-more-1-delete');
        expect(splits).toHaveLength(2);
        await act(async () => { asked?.onConfirm?.(); });
        expect(splits.map(({ name }) => name)).toEqual(['Push pull']);
    });

    it('shows the name field within the tap, before the plan is stored, as iOS opens the keyboard only then', async () => {
        await show([weekly], { step: 'plan' });
        let store = (): void => undefined;
        jest.mocked(saveTrainingSplit).mockImplementationOnce(split => new Promise(resolve => {
            store = () => { splits = [...splits, split]; resolve(true); };
        }));
        fireEvent.press(screen.getByTestId('plan-new'));
        fireEvent.changeText(screen.getByTestId('plan-name'), 'Quick');
        fireEvent(screen.getByTestId('plan-name'), 'submitEditing');
        expect(screen.queryByTestId('plan-name')).toBeNull();
        await act(async () => { store(); });
        expect(splits.map(({ name }) => name)).toEqual(['My split', 'Quick']);
    });

    it('switches to a rhythm and goes on to it', async () => {
        await show([weekly], { step: 'plan' });
        await press('plan-rhythm');
        expect(plan()?.rhythm).toBe(true);
        expect(screen.getByTestId('rhythm-1')).toBeTruthy();
    });

    it('has nothing in its other tabs without a plan', async () => {
        await show([], { step: 'day' });
        expect(screen.getByTestId('plan-list')).toBeTruthy();
        await press('plan-tab-flow');
        await press('plan-tab-muscles');
        expect(screen.getByTestId('plan-list')).toBeTruthy();
        expect(screen.queryByTestId('plan-tab-muscles-open')).toBeNull();
    });
});

describe('the tab "Ablauf" by weekdays', () => {
    it('opens a training with a tap, and the tab leads back to the week', async () => {
        await show([weekly], { step: 'flow' });
        expect(screen.getByTestId('weekday-mon-1')).toHaveTextContent(/Push/);
        await press('weekday-mon-2');
        expect(title()).toHaveTextContent('Pull');
        await press('plan-tab-flow');
        expect(screen.getByTestId('plan-flow')).toBeTruthy();
        await press('weekday-tue-rest');
        expect(screen.getByTestId('unit-1')).toBeTruthy();
    });

    it('lists a training without a weekday below, or it could not be opened', async () => {
        await show([{ ...weekly, days: [...weekly.days, day('Spare')] }], { step: 'flow' });
        await press('weekday-none-1');
        expect(title()).toHaveTextContent('Spare');
    });

    it('puts trainings on a day in the order they are tapped, and takes them off', async () => {
        await show([weekly], { step: 'flow' });
        await press('weekday-tue');
        await press('unit-2');
        await press('unit-1');
        const onTuesday = plan()?.days.filter(({ weekdays }) => weekdays?.includes(2)).map(({ name }) => name);
        expect(onTuesday).toEqual(expect.arrayContaining(['Push', 'Pull']));
        await press('unit-1');
        expect(plan()?.days.find(({ name }) => name === 'Push')?.weekdays).toEqual([1]);
    });

    it('makes a new training on a day and goes on to it; done, it leads back, and done there closes the sheet', async () => {
        await show([weekly], { step: 'flow' });
        await press('weekday-wed');
        await press('unit-new');
        expect(plan()?.days[2]).toMatchObject({ weekdays: [3], exercises: [] });
        expect(title()).toHaveTextContent(plan()?.days[2]?.name ?? '');
        // Not renamed yet: its exercises say what it is.
        expect(screen.queryByTestId('plan-name')).toBeNull();
        await press('day-done');
        expect(screen.getByTestId('weekday-wed')).toBeTruthy();
        expect(onClose).not.toHaveBeenCalled();
        await press('flow-done');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('takes no fifth training', async () => {
        const days = ['a', 'b', 'c', 'd', 'e'].map((id, index) => day(id, { weekdays: index < 4 ? [1] : [] }));
        await show([{ ...weekly, days }], { step: 'flow' });
        await press('weekday-mon');
        expect(screen.queryByTestId('unit-new')).toBeNull();
        await press('unit-5');
        expect(plan()?.days[4]?.weekdays).toEqual([]);
    });
});

describe('the tab "Ablauf" in a rhythm', () => {
    it('makes a day today by its number, or its rest, and opens a training by its name', async () => {
        await show([rhythm], { step: 'flow' });
        await press('rhythm-day-2');
        expect(plan()?.rhythmFrom).toMatchObject({ dayId: 'Pull' });
        await press('rhythm-rest-2');
        expect(plan()?.rhythmFrom?.date).not.toBe(toLocalISODate(new Date()));
        await press('rhythm-3');
        expect(title()).toHaveTextContent('Legs');
    });

    it('adds and takes away rest days', async () => {
        await show([rhythm], { step: 'flow' });
        await press('rhythm-rest-1-more');
        await press('rhythm-rest-2-less');
        expect(plan()?.days.map(({ restAfter }) => restAfter ?? 0)).toEqual([1, 0, 0]);
    });

    it('puts another training on the same day, and moves one with the grip', async () => {
        await show([rhythm], { step: 'flow' });
        await press('rhythm-1-add');
        await press('unit-3');
        expect(names()).toEqual(['Push', 'Legs', 'Pull']);
        expect(plan()?.days[1]?.sameDay).toBe(true);
        await act(async () => { fireEvent(screen.getByTestId('rhythm-3-grip'), 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } }); });
        expect(names()).toEqual(['Push', 'Pull', 'Legs']);
        await press('rhythm-new');
        expect(plan()?.days).toHaveLength(4);
        await press('day-done');
        await press('flow-done');
        expect(onClose).toHaveBeenCalledTimes(1);
        // A day needs a training: its last one stays.
        expect(plan()?.days[0]?.sameDay).toBeFalsy();
    });
});

describe('a training and its exercises', () => {
    it('changes the sets and reps, reorders, adds and takes out', async () => {
        await show([weekly], { step: 'day', dayId: 'Push' });
        await press('planned-dips-summary');
        await press('planned-sets-more');
        await act(async () => { fireEvent(screen.getByTestId('planned-dips-grip'), 'accessibilityAction', { nativeEvent: { actionName: 'moveUp' } }); });
        await press('day-add-exercise');
        await press('exercise-tile-sport:cardio');
        // The row adds it as its plus does.
        await press('exercise-cardio-tap');
        // Tapped once too often, it is taken out again.
        await press('exercise-cardio-add');
        expect(screen.getByTestId('picked-cardio')).toHaveTextContent(/2/);
        await press('exercise-cardio-remove');
        await press('exercises-done');
        await waitFor(() => expect(plan()?.days[0]?.exercises).toEqual([
            { id: 'e2', exerciseId: 'dips', sets: 3, reps: 10, drops: 0 },
            weekly.days[0]?.exercises[0],
            expect.objectContaining({ exerciseId: 'cardio', sets: 1, seconds: 1200 }),
        ]));
        await press('planned-cardio-summary');
        await press('planned-remove');
        await waitFor(() => expect(plan()?.days[0]?.exercises).toHaveLength(2));
        // The weekdays, changed in another step, are untouched.
        expect(plan()?.days[0]?.weekdays).toEqual([1]);
    });

    it('goes back from the exercises of a muscle to the tiles, then to the training', async () => {
        await show([weekly], { step: 'exercises', dayId: 'Pull' });
        await press('exercise-tile-chest');
        await press('plan-back');
        expect(screen.getByTestId('exercise-tile-chest')).toBeTruthy();
        await press('plan-back');
        expect(title()).toHaveTextContent('Pull');
    });

    it('puts a new exercise of a new sport into the training', async () => {
        await show([weekly], { step: 'exercises', dayId: 'Pull' });
        await press('exercise-new-sport');
        fireEvent.changeText(screen.getByTestId('exercise-name'), 'Wall');
        fireEvent.changeText(screen.getByTestId('exercise-sport-name'), 'Climbing');
        await press('exercise-save');
        expect(title()).toHaveTextContent('Climbing');
        await waitFor(() => expect(plan()?.days[1]?.exercises).toEqual([expect.objectContaining({ exerciseId: own[0]?.id })]));
    });

    it('starts the training as it is in the sheet', async () => {
        await show([weekly], { step: 'day', dayId: 'Push' });
        await press('planned-dips-summary');
        await press('planned-sets-more');
        await press('day-more');
        await press('day-more-start');
        expect(onStart).toHaveBeenCalledWith(expect.objectContaining({ id: 'Push', exercises: [expect.anything(), expect.objectContaining({ sets: 3 })] }));
    });

    it('shows another training, renames, copies and deletes it', async () => {
        let asked: AlertRequest | undefined;
        setAlertPresenter(request => { asked = request; });
        await show([weekly], { step: 'day', dayId: 'Push' });
        await press('day-choose');
        await press('day-choose-2');
        expect(title()).toHaveTextContent('Pull');
        await press('day-more');
        await press('day-more-rename');
        fireEvent.changeText(screen.getByTestId('plan-name'), 'Back');
        await press('plan-name-save');
        expect(names()).toEqual(['Push', 'Back']);
        await press('day-more');
        await press('day-more-copy');
        expect(plan()?.days).toHaveLength(3);
        // A copy has no weekday yet.
        expect(plan()?.days[2]?.weekdays ?? []).toEqual([]);
        await press('day-more');
        await press('day-more-delete');
        await act(async () => { asked?.onConfirm?.(); });
        expect(names()).toEqual(['Push', 'Back']);
        expect(screen.getByTestId('plan-flow')).toBeTruthy();
    });
});

describe('the tab "Muskeln"', () => {
    const open = (): string => screen.getByTestId('plan-tab-muscles-open').props.children as string;

    it('adds a suggested exercise with one tap, keeps it in its place, and takes it back', async () => {
        await show([weekly], { step: 'muscles' });
        const before = Number(open());
        const [first] = screen.getAllByTestId(/^advice-[A-Za-z0-9]+$/);
        const id = String(first?.props.testID).replace('advice-', '');
        await press(`exercise-${id}-add`);
        expect(screen.getAllByTestId(/^advice-[A-Za-z0-9]+$/)[0]?.props.testID).toBe(`advice-${id}`);
        expect(Number(open())).toBeLessThanOrEqual(before);
        const planned = () => plan()?.days.flatMap(({ exercises }) => exercises.map(({ exerciseId }) => exerciseId));
        await waitFor(() => expect(planned()).toContain(id));
        await press(`exercise-${id}-remove`);
        await waitFor(() => expect(planned()).not.toContain(id));
        // Nothing else of the training was touched.
        expect(plan()?.days[0]?.exercises).toEqual(weekly.days[0]?.exercises);
    });

    it('says where there may be too many sets, and takes some away', async () => {
        const raises = ['lateralRaises', 'cableLateralRaises', 'lateralRaisesMachine', 'dumbbellLateralRaises', 'frontRaises', 'reverseButterfly', 'reverseCableButterfly']
            .map(exerciseId => ({ id: `e-${exerciseId}`, exerciseId, sets: 5, reps: 8, drops: 0 }));
        await show([{ ...weekly, days: [day('Shoulders', { weekdays: [1], exercises: raises })] }], { step: 'muscles' });
        expect(screen.getByTestId('cover-shoulders-high')).toBeTruthy();
        expect(screen.getByTestId('legend-high')).toBeTruthy();
        const [less] = screen.getAllByTestId(/^advice-.*-less$/);
        const testID = String(less?.props.testID);
        const sets = (): number => plan()?.days[0]?.exercises.filter(({ id }) => id.startsWith('e-')).reduce((sum, entry) => sum + entry.sets, 0) ?? 0;
        await press(testID);
        await waitFor(() => expect(sets()).toBeLessThan(35));
        await press(testID);
        await waitFor(() => expect(sets()).toBe(35));
    });

    it('closes the sheet when done, and says what is missing where exercises are added', async () => {
        await show([weekly], { step: 'muscles' });
        await press('muscles-done');
        expect(onClose).toHaveBeenCalledTimes(1);
        await press('plan-tab-flow');
        await press('weekday-mon-1');
        await press('day-add-exercise');
        expect(screen.getByText('ExerciseBrowser:stillMissing')).toBeTruthy();
    });
});
