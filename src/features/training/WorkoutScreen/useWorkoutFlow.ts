import { useEffect, useRef, useState } from 'react';
import { REST_EXTENSION_SECONDS, WORKOUT_END_DELAY_MS } from '@core/constants';
import { playChoice, tickSound } from '@core/sound';
import { countDoneSets, nextExerciseOf, runningRest, stateOfExercise } from '@core/training';
import type { LoggedExercise, Workout } from '@core/training';

// A finished exercise stays open until its last tick has turned.
const LINGER_MS = 500;

/** A rest as it runs on the page. */
export interface PageRest {
    /** Another for each rest. */
    key: number;
    /** With what the user added. */
    endsAt: number;
    seconds: number;
    startsBig: boolean;
    /** The exercise it follows, by its entry in the workout. */
    afterId: string;
}

/** What {@link useWorkoutFlow} gives the workout page. */
export interface WorkoutFlow {
    /** The exercise that is open, or null when all are closed. */
    openExercise: LoggedExercise | null;
    /** The one to go on with after the rest: the open one, or the next while a finished one is about to close. */
    upNext: LoggedExercise | null;
    open: (id: string) => void;
    close: () => void;
    /** Takes over sets that were ticked off or taken back: with the sound, the rest, and the next exercise after the last set. */
    tick: (next: Workout) => void;
    rest: PageRest | null;
    extendRest: () => void;
    endRest: () => void;
    /** Goes up with every rest that is over, to light the next set up. */
    pulse: number;
    /** After the last set the user wants to go on after all: it does not end by itself again until another set is ticked off. */
    stay: () => void;
}

/** What {@link useWorkoutFlow} needs to know. */
export interface WorkoutFlowOptions {
    workout: Workout | null;
    change: (workout: Workout) => void;
    restStartsSmall: boolean;
    /** Something runs over the page that has rests of its own; the workout does not end under it. */
    isTimerOpen: boolean;
    /** Called a moment after the last set. */
    onAllDone: () => void;
}

/**
 * How the workout goes on by itself, so that there is little to tap: the exercise begun is open, after its last set the next one opens,
 * a rest comes after each set and goes when it is over, and the workout ends after the last one. Any other exercise can be opened at any time.
 * @param options - See {@link WorkoutFlowOptions}
 * @returns See {@link WorkoutFlow}
 */
export const useWorkoutFlow = ({ workout, change, restStartsSmall, isTimerOpen, onAllDone }: WorkoutFlowOptions): WorkoutFlow => {
    // What the user opened, or null when they closed it; undefined goes on by itself.
    const [chosenId, setChosenId] = useState<string | null | undefined>();
    const [finishedId, setFinishedId] = useState<string | undefined>();
    // The rest the user extended or ended, told by when it would have been over; the next set brings a new one.
    const [touched, setTouched] = useState({ end: 0, extra: 0, isOver: false });
    // When the page was opened or a set last changed: a rest that was over by then does not come again.
    const [lookedAt, setLookedAt] = useState(() => Date.now());
    // The end of the rest a set of just now began: only that one comes large, not an earlier one that shows again after a set was taken back.
    const [freshEnd, setFreshEnd] = useState(0);
    const [lingeringId, setLingeringId] = useState<string | undefined>();
    const [pulse, setPulse] = useState(0);
    const [isJustDone, setIsJustDone] = useState(false);

    const chosen = workout?.exercises.find(({ id }) => id === chosenId);
    const upNext = !workout || chosenId === null ? null : chosen ?? nextExerciseOf(workout, finishedId);
    const lingering = chosenId === undefined ? workout?.exercises.find(({ id }) => id === lingeringId) : undefined;

    const running = workout ? runningRest(workout) : null;
    const { extra, isOver } = running && touched.end === running.endsAt ? touched : { extra: 0, isOver: false };
    const endsAt = running ? running.endsAt + extra * 1000 : 0;
    const isRunning = running !== null && !isOver && !isTimerOpen && endsAt > lookedAt;
    const touchRest = (to: { extra: number; isOver: boolean }): void => { if (running) setTouched({ end: running.endsAt, ...to }); };

    const callback = useRef(onAllDone);
    useEffect(() => { callback.current = onAllDone; });
    useEffect(() => {
        if (!isJustDone || isTimerOpen) return undefined;
        const timer = setTimeout(() => callback.current(), WORKOUT_END_DELAY_MS);
        return () => clearTimeout(timer);
    }, [isJustDone, isTimerOpen]);

    useEffect(() => {
        // The very last one stays open: "Done!" comes out of its tick.
        if (lingeringId === undefined || isJustDone) return undefined;
        const timer = setTimeout(() => setLingeringId(undefined), LINGER_MS);
        return () => clearTimeout(timer);
    }, [lingeringId, isJustDone]);

    const tick = (next: Workout): void => {
        if (!workout) return;
        const before = countDoneSets(workout);
        const after = countDoneSets(next);
        playChoice(tickSound(before.done, after.done, after.total));
        change(next);
        setLookedAt(Date.now());
        const isMore = after.done > before.done;
        setIsJustDone(isMore && after.done === after.total);
        if (!isMore) return;
        // The timer has rests of its own.
        setFreshEnd(isTimerOpen ? 0 : runningRest(next)?.endsAt ?? 0);
        const finished = next.exercises.find(exercise => {
            const old = workout.exercises.find(({ id }) => id === exercise.id);
            return stateOfExercise(exercise) === 'done' && old !== undefined && stateOfExercise(old) !== 'done';
        });
        if (finished) {
            setFinishedId(finished.id);
            setLingeringId(finished.id);
            // One the user looks at meanwhile stays open.
            if (chosenId === finished.id || chosenId === null) setChosenId(undefined);
        }
    };

    return {
        openExercise: lingering ?? upNext,
        upNext,
        open: id => {
            setChosenId(id);
            // Someone who opens an exercise after the last set wants to correct something.
            setIsJustDone(false);
        },
        close: () => setChosenId(null),
        tick,
        rest: running && isRunning
            ? { key: running.endsAt, endsAt, seconds: running.seconds + extra, startsBig: !restStartsSmall && running.endsAt === freshEnd, afterId: running.exerciseId }
            : null,
        extendRest: () => touchRest({ extra: extra + REST_EXTENSION_SECONDS, isOver: false }),
        endRest: () => {
            touchRest({ extra, isOver: true });
            setPulse(count => count + 1);
        },
        pulse,
        stay: () => setIsJustDone(false),
    };
};
