// Starts or logs a training day, from the Training tab and from Start (#500).
import { deleteWorkout, loadDayActivities, loadWorkouts, saveDayActivity, saveWorkout } from '@core/storage';
import { asMeasured, asQuickWorkout, finishWorkout, measureOfEntry, restOf, startWorkout } from '@core/training';
import type { Exercise, TrainingDay, Workout } from '@core/training';
import type { ISODate } from '@core/storage/types';
import { fromLocalISODate, toLocalISODate } from '@core/utils/dates';

// The workout of a training day; exercises deleted since are skipped.
const workoutOf = (day: TrainingDay, exerciseById: ReadonlyMap<string, Exercise>, history: readonly Workout[], now: Date): Workout => {
    const known = {
        ...day,
        exercises: day.exercises.flatMap(entry => {
            const exercise = exerciseById.get(entry.exerciseId);
            return exercise ? [asMeasured(entry, exercise.measure)] : [];
        }),
    };
    return startWorkout(known, history, entry => {
        const exercise = exerciseById.get(entry.exerciseId);
        return {
            name: exercise?.name ?? '',
            rest: restOf(entry, exercise?.muscles ?? {}),
            measure: exercise && measureOfEntry(entry, exercise.measure),
            eachSide: entry.eachSide ?? exercise?.eachSide,
        };
    }, now);
};

// A training done after all is not left out any more.
const withoutRestMark = async (date: ISODate): Promise<boolean> => {
    const activity = (await loadDayActivities())[date];
    return activity?.type === 'rest' ? saveDayActivity(date, { ...activity, type: null }) : true;
};

const NOON = 12;

// Logged at noon of its day, with the sets as they were the time before it. A workout under way today is left alone.
const logPastTraining = async (day: TrainingDay, exerciseById: ReadonlyMap<string, Exercise>, date: ISODate): Promise<boolean> => {
    const noon = fromLocalISODate(date);
    noon.setHours(NOON);
    const before = (await loadWorkouts()).filter(workout => workout.date <= date);
    return (await saveWorkout(asQuickWorkout(workoutOf(day, exerciseById, before, noon)))) && withoutRestMark(date);
};

/**
 * Stores a workout of a training day: under way, or done as planned with one tap. One still under way ends
 * with what was done in it; one of the day itself then is its training. And a training left out today is not left out any more.
 * @param day - The day as planned
 * @param exerciseById - Every exercise; one that is not in it was deleted and is skipped
 * @param isDone - True to log it as done at once
 * @param date - A past day to log it for, done as planned (the calendar's "log it now"); left out, today
 * @returns Whether everything was saved
 */
export const logTraining = async (day: TrainingDay, exerciseById: ReadonlyMap<string, Exercise>, isDone: boolean, date?: ISODate): Promise<boolean> => {
    const now = new Date();
    const today = toLocalISODate(now);
    if (date !== undefined && date < today) return logPastTraining(day, exerciseById, date);
    const workouts = await loadWorkouts();
    for (const unfinished of workouts.filter(workout => workout.endedAt === null)) {
        const finished = finishWorkout(unfinished);
        if (!(await (finished ? saveWorkout(finished) : deleteWorkout(unfinished.id)))) return false;
        // Ticked off while it was under way: what was done in it is the training, not a second one as planned.
        if (isDone && finished?.dayId === day.id) return withoutRestMark(today);
    }

    const workout = workoutOf(day, exerciseById, workouts, now);
    return (await saveWorkout(isDone ? asQuickWorkout(workout) : workout)) && withoutRestMark(today);
};
