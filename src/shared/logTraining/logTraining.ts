// Starts or logs a training day, from the Training tab and from Start (#500).
import { deleteWorkout, loadDayActivities, loadWorkouts, saveDayActivity, saveWorkout } from '@core/storage';
import { asMeasured, asQuickWorkout, finishWorkout, restOf, startWorkout } from '@core/training';
import type { Exercise, TrainingDay } from '@core/training';
import { toLocalISODate } from '@core/utils/dates';

/**
 * Stores a workout of a training day: under way, or done as planned with one tap. One still under way ends
 * with what was done in it, and a training left out today is not left out any more.
 * @param day - The day as planned
 * @param exerciseById - Every exercise; one that is not in it was deleted and is skipped
 * @param isDone - True to log it as done at once
 * @returns Whether everything was saved
 */
export const logTraining = async (day: TrainingDay, exerciseById: ReadonlyMap<string, Exercise>, isDone: boolean): Promise<boolean> => {
    const now = new Date();
    const workouts = await loadWorkouts();
    for (const unfinished of workouts.filter(workout => workout.endedAt === null)) {
        const finished = finishWorkout(unfinished);
        if (!(await (finished ? saveWorkout(finished) : deleteWorkout(unfinished.id)))) return false;
    }

    const known = {
        ...day,
        exercises: day.exercises.flatMap(entry => {
            const exercise = exerciseById.get(entry.exerciseId);
            return exercise ? [asMeasured(entry, exercise.measure)] : [];
        }),
    };
    const workout = startWorkout(known, workouts, entry => {
        const exercise = exerciseById.get(entry.exerciseId);
        return { name: exercise?.name ?? '', rest: restOf(entry, exercise?.muscles ?? {}), measure: exercise?.measure };
    }, now);
    if (!(await saveWorkout(isDone ? asQuickWorkout(workout) : workout))) return false;

    const today = toLocalISODate(now);
    const activity = (await loadDayActivities())[today];
    return activity?.type === 'rest' ? saveDayActivity(today, { ...activity, type: null }) : true;
};
