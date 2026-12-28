import { screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PlannedExercise, TrainingSplit } from '@core/training';
import { day, press, resetStore, show, weekly } from './PlanSheet.test-helper';

jest.mock('@shared/useReducedMotion', () => ({ useReducedMotion: () => true }));

let closed: string | null;
beforeEach(() => {
    resetStore();
    closed = null;
    jest.mocked(AsyncStorage.getItem).mockImplementation(async key => ({ training_plan_intro: 'over', training_tired_closed: closed }[key] ?? null));
    jest.mocked(AsyncStorage.setItem).mockImplementation(async (key, value) => { if (key === 'training_tired_closed') closed = value; });
});

const rounds = (count: number): PlannedExercise => ({ id: `bag-${count}`, exerciseId: 'heavyBag', sets: count, reps: 0, drops: 0, seconds: 180 });
const boxing = day('Boxing', { weekdays: [1, 4, 6], exercises: [rounds(6)] });
const shoulders = day('Shoulders', { weekdays: [5], exercises: [{ id: 'raises', exerciseId: 'lateralRaises', sets: 5, reps: 10, drops: 0 }] });
const plan = (...days: TrainingSplit['days']): TrainingSplit => ({ ...weekly, days });

describe('the tab "Muskeln" with endurance in the plan', () => {
    it('is as ever for strength alone', async () => {
        await show([weekly], { step: 'muscles' });
        expect(screen.getByTestId('cover-best')).toBeTruthy();
        expect(screen.queryByTestId('endurance-week')).toBeNull();
        expect(screen.queryByTestId('endurance-shoulders')).toBeNull();
    });

    it('keeps the figure for the sets, and has a line and words for endurance', async () => {
        await show([plan(boxing, shoulders)], { step: 'muscles' });
        expect(screen.getByTestId('legend-best')).toBeTruthy();
        expect(screen.getByTestId('endurance-minutes')).toHaveTextContent('training:minutes');
        expect(screen.getByTestId('endurance-goal')).toHaveTextContent('EnduranceCard:missing');
        expect(screen.getByTestId('endurance-shoulders')).toHaveTextContent('training:endurance_high');
        // Without a best range they have no bar, but they are demanded.
        expect(screen.getByTestId('cover-otherLegs')).toHaveTextContent(/muscle_calves.*endurance_medium/);
        expect(screen.queryByTestId('endurance-chest')).toBeNull();
    });

    it('shows endurance on the figure when there is nothing else, and asks for no sets', async () => {
        await show([plan(boxing)], { step: 'muscles' });
        expect(screen.getByTestId('endurance-overview')).toBeTruthy();
        expect(screen.getByTestId('load-shoulders')).toHaveTextContent(/load_high/);
        expect(screen.queryByTestId('cover-best')).toBeNull();
        expect(screen.queryByTestId('plan-tab-muscles-open')).toBeNull();
    });
});

describe('the hint about two trainings in a row', () => {
    it('is closed for good, and nothing takes its place', async () => {
        await show([plan(boxing, shoulders)], { step: 'flow' });
        expect(screen.getByTestId('back-to-back')).toHaveTextContent('BackToBackNote:weekdays');
        await press('back-to-back-close');
        expect(screen.queryByTestId('back-to-back')).toBeNull();
        expect(JSON.parse(closed ?? '[]')).toEqual(['Boxing>Shoulders', 'Shoulders>Boxing']);
        screen.unmount();
        await show([plan(boxing, shoulders)], { step: 'flow' });
        expect(screen.queryByTestId('back-to-back')).toBeNull();
    });

    it('is there in a rhythm too, and not for strength alone', async () => {
        await show([{ ...plan(boxing, { ...shoulders, restAfter: 1 }), rhythm: true }], { step: 'flow' });
        expect(screen.getByTestId('back-to-back')).toHaveTextContent('BackToBackNote:rhythm');
        screen.unmount();
        await show([plan({ ...shoulders, weekdays: [4] }, { ...shoulders, id: 'again', weekdays: [5] })], { step: 'flow' });
        expect(screen.queryByTestId('back-to-back')).toBeNull();
    });
});
