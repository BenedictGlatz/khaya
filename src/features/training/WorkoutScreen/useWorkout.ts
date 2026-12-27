import { useCallback, useEffect, useRef, useState } from 'react';
import { buildCatalogue, finishWorkout, openWorkoutOf } from '@core/training';
import type { Exercise, Workout } from '@core/training';
import { deleteWorkout, loadStoredExercises, loadUserProfile, loadWorkouts, saveWorkout } from '@core/storage';
import { toEditableSettings } from '@features/settings/phaseSettings';

/** What {@link useWorkout} gives the workout page. */
export interface WorkoutLog {
    /** The workout under way; null until it is loaded. */
    workout: Workout | null;
    /** The workouts before it, the oldest first. */
    history: Workout[];
    /** What each exercise is, for its picture and whether it is a stretch. */
    exerciseById: ReadonlyMap<string, Exercise>;
    /** The user's choice that a rest comes as the small capsule. */
    restStartsSmall: boolean;
    /** Shows the changed workout at once and stores it. */
    change: (workout: Workout) => void;
    /** Stores what was done as finished, or deletes the workout when that is nothing. Answers whether it worked. */
    finish: () => Promise<boolean>;
    /** Deletes the workout. */
    discard: () => Promise<boolean>;
}

/**
 * The workout under way. Every change is stored right away, one after the other, so it goes on where it was
 * after the app was closed.
 * @param onNone - Called when there is no workout under way, as after one was ended on another device
 * @param onError - Called when a change could not be stored
 * @returns See {@link WorkoutLog}
 */
export const useWorkout = (onNone: () => void, onError: () => void): WorkoutLog => {
    const [workout, setWorkout] = useState<Workout | null>(null);
    const [history, setHistory] = useState<Workout[]>([]);
    const [exerciseById, setExerciseById] = useState<ReadonlyMap<string, Exercise>>(new Map());
    const [restStartsSmall, setRestStartsSmall] = useState(false);
    const queue = useRef<Promise<unknown>>(Promise.resolve());
    const callbacks = useRef({ onNone, onError });
    useEffect(() => { callbacks.current = { onNone, onError }; });

    useEffect(() => {
        let wanted = true;
        void Promise.all([loadWorkouts(), loadStoredExercises(), loadUserProfile()]).then(([workouts, stored, profile]) => {
            if (!wanted) return;
            const open = openWorkoutOf(workouts, new Date());
            if (!open) callbacks.current.onNone();
            // Not their names: the workout has those of the time.
            setExerciseById(new Map(buildCatalogue(stored, id => id, 'en').map(exercise => [exercise.id, exercise])));
            setRestStartsSmall(toEditableSettings(profile?.settings).restStartsSmall);
            setWorkout(open);
            setHistory(workouts.filter(other => other.id !== open?.id));
        });
        return () => { wanted = false; };
    }, []);

    // Saves must not overtake each other, or an older state would win.
    const inTurn = useCallback(async (store: () => Promise<boolean>): Promise<boolean> => {
        const stored = queue.current.then(store);
        queue.current = stored;
        const worked = await stored;
        if (!worked) callbacks.current.onError();
        return worked;
    }, []);

    return {
        workout,
        history,
        exerciseById,
        restStartsSmall,
        change: next => {
            setWorkout(next);
            void inTurn(() => saveWorkout(next));
        },
        finish: async () => {
            if (!workout) return false;
            const finished = finishWorkout(workout);
            return inTurn(() => (finished ? saveWorkout(finished) : deleteWorkout(workout.id)));
        },
        discard: async () => (workout ? inTurn(() => deleteWorkout(workout.id)) : false),
    };
};
