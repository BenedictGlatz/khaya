// How a workout goes on while it is under way: which exercise is next, which rest is running, and what went better than last time.
// The exercises can be done in any order, as a machine is often taken.
import { countDoneSets, lastSetsOf } from './workouts';
import type { LoggedExercise, LoggedSet, Workout } from './types';

const isDone = (set: LoggedSet): boolean => set.at !== null;

/** How far an exercise of a workout is. */
export type ExerciseState = 'open' | 'begun' | 'done';

/**
 * How far an exercise is.
 * @param exercise - The exercise in the workout
 * @returns `open` before its first set, `done` after its last; one without sets has nothing left to do
 */
export const stateOfExercise = (exercise: Pick<LoggedExercise, 'sets'>): ExerciseState => {
    if (exercise.sets.every(isDone)) return 'done';
    return exercise.sets.some(isDone) ? 'begun' : 'open';
};

/**
 * The exercise to go on with: one already begun, else the next open one after the last done, else the first open one.
 * @param workout - The workout
 * @param afterId - The entry that was just finished; left out, it starts from the top
 * @returns The exercise, or null when everything is done
 */
export const nextExerciseOf = (workout: Workout, afterId?: string): LoggedExercise | null => {
    const { exercises } = workout;
    const after = exercises.findIndex(({ id }) => id === afterId);
    const isOpen = (exercise: LoggedExercise): boolean => stateOfExercise(exercise) === 'open';
    return exercises.find(exercise => stateOfExercise(exercise) === 'begun') ?? exercises.slice(after + 1).find(isOpen) ?? exercises.find(isOpen) ?? null;
};

/** The rest after the latest set. */
export interface RunningRest {
    /** The exercise it follows, by its entry in the workout. */
    exerciseId: string;
    /** How long it is meant to be. */
    seconds: number;
    /** When it is over, in milliseconds. */
    endsAt: number;
}

/**
 * The rest after the latest confirmed set. There is none before a drop set, which follows
 * at once, and none after the last set of the workout.
 * @param workout - The workout
 * @returns The rest, also when it is over already, or null
 */
export const runningRest = (workout: Workout): RunningRest | null => {
    let latest: { at: number; exercise: LoggedExercise; index: number } | null = null;
    for (const exercise of workout.exercises) {
        for (const [index, { at }] of exercise.sets.entries()) {
            if (at !== null && (latest === null || at >= latest.at)) latest = { at, exercise, index };
        }
    }
    const { done, total } = countDoneSets(workout);
    if (latest === null || done === total || latest.exercise.rest === 0) return null;
    const { at, exercise, index } = latest;
    const next = exercise.sets[index + 1];
    // In a pair one waits for the partner's round too.
    const seconds = exercise.withPartner ? 2 * exercise.rest + (exercise.sets[index]?.seconds ?? 0) : exercise.rest;
    if (next?.drop && !isDone(next)) return null;
    return { exerciseId: exercise.id, seconds, endsAt: new Date(workout.startedAt).getTime() + (at + seconds) * 1000 };
};

/** What was done better than the last time. */
export interface Gain {
    name: string;
    /** More weight in the heaviest set, or more reps over all sets with the same heaviest weight. */
    by: 'kg' | 'reps';
    amount: number;
}

const heaviest = (sets: readonly LoggedSet[]): number => Math.max(...sets.map(set => set.kg ?? 0));
const allReps = (sets: readonly LoggedSet[]): number => sets.reduce((sum, set) => sum + set.reps, 0);

/**
 * What went up the most in a workout: weight before reps, and of these the exercise with the largest share.
 * @param workout - The workout
 * @param history - The workouts before it, the oldest first
 * @returns The gain, or null when nothing went up or nothing was done before
 */
export const biggestGain = (workout: Workout, history: readonly Workout[]): Gain | null => {
    const gains = workout.exercises.flatMap(({ exerciseId, name, measure, sets }): (Gain & { share: number })[] => {
        const now = sets.filter(isDone);
        const before = lastSetsOf(history, exerciseId);
        // What goes by time has no weight and no reps to compare.
        if (measure || now.length === 0 || before.length === 0 || before.some(set => set.seconds !== undefined)) return [];
        const [kg, kgBefore] = [heaviest(now), heaviest(before)];
        // To the decimal the app shows.
        if (kg > kgBefore) return [{ name, by: 'kg', amount: Math.round((kg - kgBefore) * 100) / 100, share: (kg - kgBefore) / Math.max(1, kgBefore) }];
        const more = allReps(now) - allReps(before);
        // Less weight for more reps is another way to train, not a gain.
        return kg === kgBefore && more > 0 ? [{ name, by: 'reps', amount: more, share: more / Math.max(1, allReps(before)) }] : [];
    });
    const heavier = gains.filter(({ by }) => by === 'kg');
    const [first, ...others] = heavier.length > 0 ? heavier : gains;
    if (!first) return null;
    const { name, by, amount } = others.reduce((best, gain) => (gain.share > best.share ? gain : best), first);
    return { name, by, amount };
};
