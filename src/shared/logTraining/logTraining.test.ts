import { deleteWorkout, loadDayActivities, loadWorkouts, saveDayActivity, saveWorkout } from '@core/storage';
import type { Exercise, TrainingDay } from '@core/training';
import { toLocalISODate } from '@core/utils/dates';
import { logTraining } from './logTraining';

const day: TrainingDay = {
    id: 'push', name: 'Push',
    exercises: [{ id: 'a', exerciseId: 'dips', sets: 2, reps: 8, drops: 0 }, { id: 'b', exerciseId: 'gone', sets: 1, reps: 8, drops: 0 }],
};
const dips: Exercise = { id: 'dips', name: 'Dips', muscles: { triceps: 1 }, group: 'triceps', sport: 'strength', measure: 'sets', trains: 'strength', effort: 'medium', demands: {}, origin: 'own' };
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

    it('logs a past day at its own noon, and leaves what is under way today alone', async () => {
        const underWay = { id: 'w', date: toLocalISODate(new Date()), startedAt: new Date().toISOString(), endedAt: null, dayId: 'legs', dayName: 'Legs', exercises: [] };
        jest.mocked(loadWorkouts).mockResolvedValue([underWay]);
        jest.mocked(loadDayActivities).mockResolvedValue({ '2026-12-08': { type: 'rest', hours: null } });
        expect(await logTraining(day, exercises, true, '2026-12-08')).toBe(true);
        expect(saveWorkout).toHaveBeenCalledTimes(1);
        const [workout] = jest.mocked(saveWorkout).mock.calls[0] ?? [];
        expect(workout).toMatchObject({ date: '2026-12-08', quick: true, dayId: 'push' });
        expect(new Date(workout?.startedAt ?? '').getHours()).toBe(12);
        expect(saveDayActivity).toHaveBeenCalledWith('2026-12-08', { type: null, hours: null });
    });

    it('ends the training under way as it was done when it is ticked off, and logs it as planned when nothing was', async () => {
        const at = (done: number | null) => ({
            id: 'w', date: toLocalISODate(new Date()), startedAt: new Date().toISOString(), endedAt: null, dayId: 'push', dayName: 'Push',
            exercises: [{ id: 'a', exerciseId: 'dips', name: 'Dips', rest: 90, sets: [{ kg: 20, reps: 8, at: done }, { kg: 20, reps: 8, at: null }] }],
        });
        jest.mocked(loadWorkouts).mockResolvedValue([at(60)]);
        expect(await logTraining(day, exercises, true)).toBe(true);
        expect(saveWorkout).toHaveBeenCalledTimes(1);
        expect(jest.mocked(saveWorkout).mock.calls[0]?.[0]).toMatchObject({ id: 'w', endedAt: expect.any(String), exercises: [{ sets: [{ kg: 20, at: 60 }] }] });

        jest.mocked(saveWorkout).mockClear();
        jest.mocked(loadWorkouts).mockResolvedValue([at(null)]);
        await logTraining(day, exercises, true);
        expect(deleteWorkout).toHaveBeenCalledWith('w');
        expect(jest.mocked(saveWorkout).mock.calls[0]?.[0]).toMatchObject({ quick: true, dayId: 'push' });
    });

    it('logs both sides of an exercise done once per side', async () => {
        const stretch: Exercise = { ...dips, id: 'hip', name: 'Hip', sport: 'stretching', measure: 'holds', eachSide: true };
        const stretching: TrainingDay = { id: 's', name: 'Stretching', exercises: [{ id: 'h', exerciseId: 'hip', sets: 2, reps: 0, drops: 0, seconds: 45 }] };
        await logTraining(stretching, new Map([[stretch.id, stretch]]), true);
        const [workout] = jest.mocked(saveWorkout).mock.calls[0] ?? [];
        expect(workout?.exercises[0]).toMatchObject({ measure: 'holds', rest: 10, sets: [{ side: 'left', seconds: 45 }, { side: 'right' }, { side: 'left' }, { side: 'right' }] });
    });
});
