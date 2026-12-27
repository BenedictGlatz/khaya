import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { saveActiveSplitId, saveTrainingSplit } from '@core/storage';
import { setAlertPresenter } from '@core/utils/confirmAlert';
import type { AlertRequest } from '@core/utils/confirmAlert';
import { day, names, onClose, onStart, other, plan, press, resetStore, show, device, title, weekly } from './PlanSheet.test-helper';

// Nothing moves: what is looked at is where things lead.
jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => true }));

beforeEach(resetStore);
afterEach(() => setAlertPresenter(null));

describe('the tab "Plan"', () => {
    it('chooses, copies and renames a plan', async () => {
        await show([weekly, other], { step: 'plan' });
        expect(screen.getByTestId('plan-1').props['aria-checked'] ?? screen.getByTestId('plan-1').props.accessibilityState?.checked).toBe(true);
        await press('plan-more-1');
        await press('plan-more-1-copy');
        expect(device.splits).toHaveLength(3);
        // Its name can be typed at once, and is kept also without "Save".
        fireEvent.changeText(screen.getByTestId('plan-name'), 'Holiday');
        await press('plan-weekdays');
        expect(device.splits[2]?.name).toBe('Holiday');
        expect(plan()?.name).toBe('My split');
        await press('plan-tab-plan');
        // The copy is not taken into use.
        expect(saveActiveSplitId).not.toHaveBeenCalled();
        await press('plan-more-2');
        await press('plan-more-2-rename');
        fireEvent.changeText(screen.getByTestId('plan-name'), ' Upper ');
        await press('plan-name-save');
        expect(device.splits[1]?.name).toBe('Upper');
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
        expect(device.splits[1]).toMatchObject({ name: 'Push pull', days: [] });
        await press('plan-more-1');
        await press('plan-more-1-delete');
        expect(device.splits).toHaveLength(2);
        await act(async () => { asked?.onConfirm?.(); });
        expect(device.splits.map(({ name }) => name)).toEqual(['Push pull']);
    });

    it('shows the name field within the tap, before the plan is stored, as iOS opens the keyboard only then', async () => {
        await show([weekly], { step: 'plan' });
        let store = (): void => undefined;
        jest.mocked(saveTrainingSplit).mockImplementationOnce(split => new Promise(resolve => {
            store = () => { device.splits = [...device.splits, split]; resolve(true); };
        }));
        fireEvent.press(screen.getByTestId('plan-new'));
        fireEvent.changeText(screen.getByTestId('plan-name'), 'Quick');
        fireEvent(screen.getByTestId('plan-name'), 'submitEditing');
        expect(screen.queryByTestId('plan-name')).toBeNull();
        await act(async () => { store(); });
        expect(device.splits.map(({ name }) => name)).toEqual(['My split', 'Quick']);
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
        await waitFor(() => expect(plan()?.days[1]?.exercises).toEqual([expect.objectContaining({ exerciseId: device.own[0]?.id })]));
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
