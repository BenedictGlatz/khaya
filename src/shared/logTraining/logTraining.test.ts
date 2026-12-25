import { loadDayActivities, loadWorkouts, saveDayActivity, saveWorkout } from '@core/storage';
import type { Exercise, TrainingDay } from '@core/training';
import { toLocalISODate } from '@core/utils/dates';
import { logTraining } from './logTraining';

const day: TrainingDay = {
    id: 'push', name: 'Push',
    exercises: [{ id: 'a', exerciseId: 'dips', sets: 2, reps: 8, drops: 0 }, { id: 'b', exerciseId: 'gone', sets: 1, reps: 8, drops: 0 }],
};
const dips: Exercise = { id: 'dips', name: 'Dips', muscles: { triceps: 1 }, group: 'triceps', sport: 'strength', measure: 'sets', origin: 'own' };
const exercises = new Map([[dips.id, dips]]);

beforeEach(() => {
    jest.mocked(saveWorkout).mockClear();
    jest.mocked(saveDayActivity).mockClear();
    jest.mocked(loadWorkouts).mockResolvedValue([]);
    jest.mocked(loadDayActivities).mockResolvedValue({});
});

describe('logTraining', () => {
    it('logs a day as done with one tap, without its deleted exercise', async () => {
        expect(await logTraining(day, exercises, true)).toBe(true);
        const [workout] = jest.mocked(saveWorkout).mock.calls[0] ?? [];
        expect(workout).toMatchObject({ quick: true, dayId: 'push', exercises: [{ name: 'Dips', sets: [{ reps: 8, at: 0 }, { reps: 8, at: 0 }] }] });
        expect(workout?.endedAt).toBe(workout?.startedAt);
        expect(saveDayActivity).not.toHaveBeenCalled();
    });

    it('starts a day, and it is not left out any more', async () => {
        const today = toLocalISODate(new Date());
        jest.mocked(loadDayActivities).mockResolvedValue({ [today]: { type: 'rest', hours: null } });
        await logTraining(day, exercises, false);
        expect(jest.mocked(saveWorkout).mock.calls[0]?.[0].endedAt).toBeNull();
        expect(saveDayActivity).toHaveBeenCalledWith(today, { type: null, hours: null });
    });
});
