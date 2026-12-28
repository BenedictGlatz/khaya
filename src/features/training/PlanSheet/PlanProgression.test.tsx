// The progression of an exercise, set in its card in the plan sheet (#529).
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { loadWorkouts } from '@core/storage';
import { newPercentProgression } from '@core/training';
import type { PlannedExercise, Progression, TrainingSplit, Workout } from '@core/training';
import { addDays, startOfWeek, toLocalISODate } from '@core/utils/dates';
import { day, plan, press, resetStore, show, weekly } from './PlanSheet.test-helper';

const thisWeek = startOfWeek(new Date(), 1);
const weekStart = (weeksFromNow = 0): string => toLocalISODate(addDays(thisWeek, weeksFromNow * 7));
const dips = (id: string, progression?: Progression): PlannedExercise => ({ id, exerciseId: 'dips', sets: 3, reps: 8, drops: 0, ...(progression ? { progression } : {}) });
const planWith = (...entries: PlannedExercise[]): TrainingSplit =>
    ({ ...weekly, days: entries.map((entry, index) => day(`Day ${index + 1}`, { exercises: [entry] })) });
const stored = (index = 0): PlannedExercise | undefined => plan()?.days[index]?.exercises[0];
const open = async (split: TrainingSplit): Promise<void> => {
    await show([split], { step: 'day', dayId: 'Day 1' });
    await press('planned-dips-summary');
};

beforeEach(() => {
    resetStore();
    jest.mocked(loadWorkouts).mockResolvedValue([]);
});

describe('the progression of an exercise', () => {
    it('is off at first, and goes by a range of reps instead of the planned ones', async () => {
        await open(planWith(dips('a')));
        expect(screen.getByTestId('planned-reps')).toBeTruthy();
        expect(screen.queryByTestId('progression-min')).toBeNull();
        await press('progression-reps');
        expect(screen.queryByTestId('planned-reps')).toBeNull();
        expect(screen.getByTestId('planned-dips-summary')).toHaveTextContent('3 × 8–12');
        await press('progression-min-less');
        await press('progression-step-less');
        await waitFor(() => expect(stored()).toEqual({ ...dips('a'), reps: 7, progression: { kind: 'reps', min: 7, max: 12, step: 2 } }));
        await press('progression-off');
        await waitFor(() => expect(stored()).toEqual({ ...dips('a'), reps: 7 }));
    });

    it('starts a percent cycle this week with the max of the best set, which can be typed with decimals', async () => {
        const past: Workout = {
            id: 'w', date: '2026-01-05', startedAt: '2026-01-05T10:00:00.000Z', endedAt: '2026-01-05T11:00:00.000Z', dayId: 'x', dayName: 'x',
            exercises: [{ id: 'x', exerciseId: 'dips', name: 'Dips', rest: 90, sets: [{ kg: 150, reps: 5, at: 1 }] }],
        };
        jest.mocked(loadWorkouts).mockResolvedValue([past]);
        await open(planWith(dips('a')));
        await press('progression-percent');
        expect(screen.getByTestId('progression-calculation-max').props.value).toBe('175');
        await act(async () => { fireEvent.changeText(screen.getByTestId('progression-calculation-max'), '202,5'); });
        await waitFor(() => expect(stored()?.progression).toEqual(newPercentProgression(202.5, weekStart())));
    });

    it('asks for a max when none is known, and warns above 100 percent', async () => {
        await open(planWith(dips('a', { ...newPercentProgression(0, weekStart()), start: 90 })));
        expect(screen.getByTestId('progression-now')).toHaveTextContent('progression:noMax');
        expect(screen.getByTestId('progression-over')).toBeTruthy();
        await press('progression-adjust');
        await press('progression-increase-less');
        await press('progression-increase-less');
        expect(screen.queryByTestId('progression-over')).toBeNull();
    });

    it('starts again and repeats a week for every exercise in step, also of other trainings', async () => {
        const cycle = newPercentProgression(100, weekStart(-2));
        await open(planWith(dips('a', cycle), dips('b', { ...cycle, max: 80 }), dips('c', { ...cycle, from: weekStart(-1) })));
        await press('progression-adjust');
        await act(async () => { fireEvent(screen.getByTestId('progression-repeat'), 'valueChange', true); });
        await waitFor(() => expect([stored(0), stored(1), stored(2)].map(entry => (entry?.progression as { repeated?: string }).repeated)).toEqual([weekStart(), weekStart(), undefined]));
        await press('progression-restart');
        await waitFor(() => expect([stored(0), stored(1), stored(2)].map(entry => (entry?.progression as { from?: string }).from)).toEqual([weekStart(), weekStart(), weekStart(-1)]));
    });

    it('is not offered for a warm-up or sets by time', async () => {
        await open(planWith({ ...dips('a'), sets: 0 }));
        expect(screen.queryByTestId('progression-off')).toBeNull();
        await press('planned-sets-more');
        expect(screen.getByTestId('progression-off')).toBeTruthy();
        await press('planned-by-time');
        expect(screen.queryByTestId('progression-off')).toBeNull();
    });
});
