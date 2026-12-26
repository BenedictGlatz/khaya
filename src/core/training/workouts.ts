import { toLocalISODate } from '@core/utils/dates';
import { createTrainingId } from './splits';
import { isTimed, toMinutes } from './sports';
import type { LoggedExercise, LoggedSet, Measure, TrainingDay, Workout } from './types';

/** What starting a workout needs to know about an exercise. */
export interface ExerciseInfo {
    name: string;
    /** The rest after each set, in seconds. */
    rest: number;
    measure?: Measure;
    /** Whether each set is done once per side. */
    eachSide?: boolean;
}

const isDone = (set: LoggedSet): boolean => set.at !== null;

/**
 * The sets of an exercise in the latest workout it was trained in.
 * @param history - Every workout, the oldest first
 * @param exerciseId - The exercise
 * @returns The confirmed sets, or none when it was never trained
 */
export const lastSetsOf = (history: readonly Workout[], exerciseId: string): LoggedSet[] => {
    for (const workout of [...history].reverse()) {
        const sets = workout.exercises.filter(exercise => exercise.exerciseId === exerciseId).flatMap(exercise => exercise.sets.filter(isDone));
        if (sets.length > 0) return sets;
    }
    return [];
};

/**
 * A workout of a training day, its sets filled in as they were last time and waiting to be confirmed. A set
 * that is new takes over the last one's weight; an exercise never trained has the planned reps and no weight. One by
 * time has the planned time.
 * @param day - The day as planned
 * @param history - Every workout, the oldest first
 * @param infoOf - The name and rest of a planned exercise
 * @param now - The time it starts
 * @returns The workout, ready to store
 */
export const startWorkout = (
    day: TrainingDay,
    history: readonly Workout[],
    infoOf: (entry: TrainingDay['exercises'][number]) => ExerciseInfo,
    now: Date,
): Workout => ({
    id: createTrainingId(),
    date: toLocalISODate(now),
    startedAt: now.toISOString(),
    endedAt: null,
    dayId: day.id,
    dayName: day.name,
    exercises: day.exercises.map(entry => {
        const { name, rest, measure, eachSide } = infoOf(entry);
        // One set per side is two to confirm, the left one first.
        const perSide = (sets: LoggedSet[]): LoggedSet[] =>
            (eachSide ? sets.flatMap(set => [{ ...set, side: 'left' as const }, { ...set, side: 'right' as const }]) : sets);
        const base = { id: entry.id, exerciseId: entry.exerciseId, name, rest };
        const { seconds } = entry;
        if (seconds !== undefined) {
            const timed = measure === 'rounds' || measure === 'holds' ? measure : 'minutes';
            return { ...base, measure: timed, sets: perSide(Array.from({ length: entry.sets }, () => ({ kg: null, reps: 0, seconds, at: null }))) };
        }
        // Both sides of last time stand for one set.
        const last = lastSetsOf(history, entry.exerciseId).filter(set => !isTimed(set) && set.side !== 'right');
        const fill = (count: number, isDrop: boolean): LoggedSet[] => {
            const before = last.filter(set => Boolean(set.drop) === isDrop);
            return Array.from({ length: count }, (_, index) => {
                const same = before[index] ?? before[before.length - 1];
                return { kg: same?.kg ?? null, reps: same?.reps ?? entry.reps, at: null, ...(isDrop ? { drop: true as const } : {}) };
            });
        };
        return { ...base, sets: perSide([...fill(entry.sets, false), ...fill(entry.drops, true)]) };
    }),
});

const withExercise = (workout: Workout, id: string, change: (exercise: LoggedExercise) => LoggedExercise): Workout =>
    ({ ...workout, exercises: workout.exercises.map(exercise => (exercise.id === id ? change(exercise) : exercise)) });

/** What the user fills in about a set. */
export type SetChange = Partial<Pick<LoggedSet, 'kg' | 'reps' | 'seconds' | 'km' | 'bpm'>>;

/**
 * The workout with what was done in a set changed. A new weight or length is taken over by the later sets that had
 * the same one and are not confirmed yet.
 * @param workout - The workout
 * @param exerciseId - The exercise's entry in it
 * @param index - The set's place
 * @param change - The new values
 * @returns A new workout
 */
export const withSetChanged = (workout: Workout, exerciseId: string, index: number, change: SetChange): Workout =>
    withExercise(workout, exerciseId, exercise => {
        const changed = exercise.sets[index];
        if (!changed) return exercise;
        return {
            ...exercise,
            sets: exercise.sets.map((set, place) => {
                if (place === index) return { ...set, ...change };
                if (place < index || isDone(set) || set.drop !== changed.drop) return set;
                if (change.kg !== undefined && set.kg === changed.kg) return { ...set, kg: change.kg };
                return change.seconds !== undefined && set.seconds === changed.seconds ? { ...set, seconds: change.seconds } : set;
            }),
        };
    });

const secondsInto = (workout: Workout, now: Date): number => Math.max(0, Math.round((now.getTime() - new Date(workout.startedAt).getTime()) / 1000));

/**
 * The workout with every round of an exercise confirmed at once, or all open again when they were.
 * @param workout - The workout
 * @param exerciseId - The exercise's entry in it
 * @param now - The time now
 * @returns A new workout
 */
export const withRoundsToggled = (workout: Workout, exerciseId: string, now: Date): Workout =>
    withExercise(workout, exerciseId, exercise => {
        const at = exercise.sets.every(isDone) ? null : secondsInto(workout, now);
        return { ...exercise, sets: exercise.sets.map(set => ({ ...set, at: at === null ? null : set.at ?? at })) };
    });

/**
 * The workout with a set confirmed, or open again when it was.
 * @param workout - The workout
 * @param exerciseId - The exercise's entry in it
 * @param index - The set's place
 * @param now - The time now
 * @returns A new workout
 */
export const withSetToggled = (workout: Workout, exerciseId: string, index: number, now: Date): Workout => {
    const at = secondsInto(workout, now);
    return withExercise(workout, exerciseId, exercise => ({
        ...exercise,
        sets: exercise.sets.map((set, place) => (place === index ? { ...set, at: isDone(set) ? null : at } : set)),
    }));
};

/**
 * The workout with sets confirmed that a timer ran through. One confirmed before stays as it was.
 * @param workout - The workout
 * @param sets - The sets, each by its exercise's entry and its place
 * @param now - The time now
 * @returns A new workout
 */
export const withSetsConfirmed = (workout: Workout, sets: readonly { exerciseId: string; set: number }[], now: Date): Workout => {
    const at = secondsInto(workout, now);
    return {
        ...workout,
        exercises: workout.exercises.map(exercise => ({
            ...exercise,
            sets: exercise.sets.map((set, place) => (!isDone(set) && sets.some(ran => ran.exerciseId === exercise.id && ran.set === place) ? { ...set, at } : set)),
        })),
    };
};

/**
 * The first set of a workout that is still open.
 * @param workout - The workout
 * @returns Its exercise's entry and its place, or null when everything is done
 */
export const nextOpenSet = (workout: Workout): { exerciseId: string; set: number } | null => {
    for (const exercise of workout.exercises) {
        const set = exercise.sets.findIndex(({ at }) => at === null);
        if (set >= 0) return { exerciseId: exercise.id, set };
    }
    return null;
};

/**
 * The workout with one set more at an exercise, like its last one; both sides of it, where they are done apart.
 * @param workout - The workout
 * @param exerciseId - The exercise's entry in it
 * @returns A new workout
 */
export const withSetAdded = (workout: Workout, exerciseId: string): Workout =>
    withExercise(workout, exerciseId, exercise => {
        const last = exercise.sets[exercise.sets.length - 1];
        // Distance and heart rate were those of the last one alone.
        const { km: _km, bpm: _bpm, ...same } = last ?? { kg: null, reps: 0 };
        if (last?.side) return { ...exercise, sets: [...exercise.sets, { ...same, at: null, side: 'left' }, { ...same, at: null, side: 'right' }] };
        return { ...exercise, sets: [...exercise.sets, last ? { ...same, at: null } : { kg: null, reps: 0, at: null }] };
    });

/**
 * The workout without the last set of an exercise, both sides of it.
 * @param workout - The workout
 * @param exerciseId - The exercise's entry in it
 * @returns A new workout
 */
export const withSetRemoved = (workout: Workout, exerciseId: string): Workout =>
    withExercise(workout, exerciseId, exercise => ({ ...exercise, sets: exercise.sets.slice(0, exercise.sets.at(-1)?.side ? -2 : -1) }));

/**
 * How many sets of a workout are confirmed.
 * @param workout - The workout
 * @returns The confirmed sets, and all of them
 */
export const countDoneSets = (workout: Workout): { done: number; total: number } => {
    const sets = workout.exercises.flatMap(exercise => exercise.sets);
    return { done: sets.filter(isDone).length, total: sets.length };
};

/**
 * When the rest after the latest confirmed set is over. There is none before a drop set, which follows
 * at once, and none after the last set of the workout.
 * @param workout - The workout
 * @returns The time in milliseconds, or null
 */
export const restEndsAt = (workout: Workout): number | null => {
    let latest: { at: number; exercise: LoggedExercise; index: number } | null = null;
    for (const exercise of workout.exercises) {
        exercise.sets.forEach((set, index) => {
            if (set.at !== null && (latest === null || set.at >= latest.at)) latest = { at: set.at, exercise, index };
        });
    }
    // TypeScript does not follow the assignment inside the callback.
    const last = latest as { at: number; exercise: LoggedExercise; index: number } | null;
    const { done, total } = countDoneSets(workout);
    if (last === null || done === total || last.exercise.rest === 0) return null;
    const next = last.exercise.sets[last.index + 1];
    if (next?.drop && !isDone(next)) return null;
    return new Date(workout.startedAt).getTime() + (last.at + last.exercise.rest) * 1000;
};

/**
 * The workout as it is kept: only what was done, ended with the last confirmed set, so that one
 * forgotten and closed days later is not days long.
 * @param workout - The workout
 * @returns The finished workout, or null when no set was confirmed
 */
export const finishWorkout = (workout: Workout): Workout | null => {
    const exercises = workout.exercises
        .map(exercise => ({ ...exercise, sets: exercise.sets.filter(isDone) }))
        .filter(exercise => exercise.sets.length > 0);
    if (exercises.length === 0) return null;
    const lastSet = Math.max(...exercises.flatMap(exercise => exercise.sets.map(set => set.at ?? 0)));
    return { ...workout, endedAt: new Date(new Date(workout.startedAt).getTime() + lastSet * 1000).toISOString(), exercises };
};

/**
 * A workout logged as done with one tap: every set as it is filled in, without the times.
 * @param workout - The workout as started
 * @returns The finished workout
 */
export const asQuickWorkout = (workout: Workout): Workout => ({
    ...workout,
    endedAt: workout.startedAt,
    quick: true,
    exercises: workout.exercises.map(exercise => ({ ...exercise, sets: exercise.sets.map(set => ({ ...set, at: 0 })) })),
});

// A workout left open for longer was forgotten.
const LONGEST_WORKOUT_MS = 12 * 60 * 60 * 1000;

/**
 * The workout under way.
 * @param workouts - Every workout, the oldest first
 * @param now - The time now
 * @returns The latest one that is not ended nor forgotten, or null
 */
export const openWorkoutOf = (workouts: readonly Workout[], now: Date): Workout | null =>
    [...workouts].reverse().find(workout => workout.endedAt === null && now.getTime() - new Date(workout.startedAt).getTime() < LONGEST_WORKOUT_MS) ?? null;

/**
 * Sets one after the other with the same weight, put together.
 * @param sets - The sets in their order
 * @returns Each weight with the reps of its sets
 */
export const groupByWeight = (sets: readonly LoggedSet[]): { kg: number | null; reps: number[] }[] => {
    const groups: { kg: number | null; reps: number[] }[] = [];
    for (const set of sets) {
        const last = groups[groups.length - 1];
        if (last && last.kg === set.kg) last.reps.push(set.reps);
        else groups.push({ kg: set.kg, reps: [set.reps] });
    }
    return groups;
};

/** What an exercise's progress is measured by. */
export type ProgressMetric = 'kg' | 'reps' | 'minutes' | 'km' | 'seconds';

/** An exercise in one workout. */
export interface ProgressPoint {
    workoutId: string;
    date: string;
    /** The heaviest weight, 0 with bodyweight only. */
    kg: number;
    /** The most reps of a set. */
    reps: number;
    /** The time and distance of all sets together, 0 for one not by time. */
    minutes: number;
    km: number;
    /** The longest hold, 0 for one not held. */
    seconds: number;
    sets: LoggedSet[];
}

/**
 * How an exercise went in every workout it was trained in.
 * @param history - Every workout, the oldest first
 * @param exerciseId - The exercise
 * @returns The workouts, the oldest first
 */
export const progressOf = (history: readonly Workout[], exerciseId: string): ProgressPoint[] =>
    history.flatMap(workout => {
        const entries = workout.exercises.filter(exercise => exercise.exerciseId === exerciseId);
        const sets = entries.flatMap(exercise => exercise.sets.filter(isDone));
        if (sets.length === 0) return [];
        const isHeld = entries.some(exercise => exercise.measure === 'holds');
        return [{
            workoutId: workout.id,
            date: workout.date,
            kg: Math.max(...sets.map(set => set.kg ?? 0)),
            reps: Math.max(...sets.map(set => set.reps)),
            minutes: isHeld ? 0 : toMinutes(sets.reduce((sum, set) => sum + (set.seconds ?? 0), 0)),
            seconds: isHeld ? Math.max(...sets.map(set => set.seconds ?? 0)) : 0,
            km: Math.round(sets.reduce((sum, set) => sum + (set.km ?? 0), 0) * 100) / 100,
            sets,
        }];
    });

/** A set with the day it was done. */
export interface BestSet {
    date: string;
    set: LoggedSet;
}

/**
 * The best set of an exercise: the heaviest one, of those the one with the most reps; with bodyweight only
 * the one with the most reps; by time the longest one.
 * @param points - Its progress, the oldest first
 * @returns The set and when it was done first, or null when it was never trained
 */
export const bestSetOf = (points: readonly ProgressPoint[]): BestSet | null => {
    let best: BestSet | null = null;
    for (const { date, sets } of points) {
        for (const set of sets) {
            const ahead = best === null ? 1 : (set.kg ?? 0) - (best.set.kg ?? 0) || set.reps - best.set.reps || (set.seconds ?? 0) - (best.set.seconds ?? 0);
            if (ahead > 0) best = { date, set };
        }
    }
    return best;
};

/**
 * How long a workout took, from its start to its last set.
 * @param workout - The workout
 * @returns Whole minutes, at least 1; 0 while it is under way, or when it was logged with one tap
 */
export const workoutMinutes = (workout: Pick<Workout, 'startedAt' | 'endedAt' | 'quick'>): number =>
    (workout.endedAt === null || workout.quick ? 0 : Math.max(1, Math.round((new Date(workout.endedAt).getTime() - new Date(workout.startedAt).getTime()) / 60000)));

/**
 * What to draw for an exercise at first: the minutes of one by time, the seconds of one held, else the weight, or the reps when it was always done with bodyweight.
 * @param points - Its progress
 * @returns The measure
 */
export const mainMetric = (points: readonly ProgressPoint[]): ProgressMetric => {
    if (points.some(point => point.minutes > 0)) return 'minutes';
    if (points.some(point => point.seconds > 0)) return 'seconds';
    return points.some(point => point.kg > 0) ? 'kg' : 'reps';
};

/**
 * What was done in a workout.
 * @param workout - The workout
 * @returns The confirmed sets, holds among them, the rounds, and the minutes of sessions and rounds
 */
export const doneAmounts = (workout: Workout): { sets: number; rounds: number; minutes: number } => {
    let sets = 0;
    let rounds = 0;
    let seconds = 0;
    for (const exercise of workout.exercises) {
        if (exercise.measure === 'rounds') rounds += exercise.sets.filter(isDone).length;
        for (const set of exercise.sets.filter(isDone)) {
            if (exercise.measure === 'holds' || !isTimed(set)) sets += set.side ? 0.5 : 1;
            else seconds += set.seconds ?? 0;
        }
    }
    // Both sides of a set make one; one side alone still counts as done.
    return { sets: Math.ceil(sets), rounds, minutes: toMinutes(seconds) };
};
