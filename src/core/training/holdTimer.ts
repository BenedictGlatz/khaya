// The timer for holds and rounds. It goes by the clock and not by counting ticks, so that it is still right
// after the phone was locked: whoever draws it asks `timerView` what is on now, and `finishedBetween` what to confirm.
import type { LoggedExercise, Workout } from './types';

const MS = 1000;

/** One stretch of time: a set to hold, a round, the partner's round after it, or the rest in between. */
export interface TimerPhase {
    kind: 'work' | 'partner' | 'rest';
    /** The exercise's entry in the workout, and the place of its set; for a rest, those of what comes after it. */
    exerciseId: string;
    set: number;
    seconds: number;
}

/** A timer with its phases one after the other. */
export interface HoldTimer {
    phases: readonly TimerPhase[];
    /** Milliseconds run through before `runningSince`. */
    elapsed: number;
    /** When it was started or went on, as a time in milliseconds; null while it is paused. */
    runningSince: number | null;
}

/** What a timer shows. */
export interface TimerView {
    /** The phase it is in, null when it is over. */
    phase: TimerPhase | null;
    /** The next set to do or to wait for, for "next up"; null after the last. */
    next: TimerPhase | null;
    /** Whole seconds left in the phase, as counted down: 32 until the 32nd second is over. */
    secondsLeft: number;
    /** How much of the phase is over, 0 to 1, for the ring. */
    progress: number;
    /** Seconds left of everything, the rests included. */
    totalLeft: number;
}

const isOpenByTime = (exercise: LoggedExercise, index: number): boolean => {
    const set = exercise.sets[index];
    return set !== undefined && set.at === null && set.seconds !== undefined;
};

/**
 * The timer from one set on: through the sets of its exercise that are still open, in a pair with the partner's in between.
 * @param workout - The workout
 * @param exerciseId - The exercise's entry in it
 * @param from - The place of the set to begin with
 * @param now - The time now in milliseconds
 * @returns A running timer
 */
export const startTimer = (workout: Workout, exerciseId: string, from: number, now: number): HoldTimer => {
    const exercise = workout.exercises.find(({ id }) => id === exerciseId);
    const phases: TimerPhase[] = [];
    exercise?.sets.forEach((set, index) => {
        if (index < from || !isOpenByTime(exercise, index)) return;
        for (const kind of exercise.withPartner ? ['work', 'partner'] as const : ['work'] as const) {
            if (phases.length > 0 && exercise.rest > 0) phases.push({ kind: 'rest', exerciseId, set: index, seconds: exercise.rest });
            phases.push({ kind, exerciseId, set: index, seconds: set.seconds ?? 0 });
        }
    });
    return { phases, elapsed: 0, runningSince: now };
};

const elapsedAt = (timer: HoldTimer, now: number): number => timer.elapsed + (timer.runningSince === null ? 0 : now - timer.runningSince);

/**
 * What a timer shows at a time.
 * @param timer - The timer
 * @param now - The time in milliseconds
 * @returns See {@link TimerView}
 */
export const timerView = (timer: HoldTimer, now: number): TimerView => {
    const elapsed = elapsedAt(timer, now);
    let start = 0;
    let left: TimerView | null = null;
    let end = 0;
    timer.phases.forEach((phase, index) => {
        const length = phase.seconds * MS;
        if (left === null && elapsed < start + length) {
            left = {
                phase,
                next: timer.phases.slice(index + 1).find(({ kind }) => kind !== 'rest') ?? null,
                secondsLeft: Math.ceil((start + length - elapsed) / MS),
                progress: (elapsed - start) / length,
                totalLeft: 0,
            };
        }
        start += length;
        end = start;
    });
    if (left === null) return { phase: null, next: null, secondsLeft: 0, progress: 1, totalLeft: 0 };
    return { ...(left as TimerView), totalLeft: Math.ceil((end - elapsed) / MS) };
};

/**
 * The sets that ran out between two times, to be confirmed. More than one after the phone was locked.
 * @param timer - The timer, unchanged between the two
 * @param before - The time it was looked at last
 * @param now - The time now
 * @returns The phases of the sets
 */
export const finishedBetween = (timer: HoldTimer, before: number, now: number): TimerPhase[] => {
    const [from, to] = [elapsedAt(timer, before), elapsedAt(timer, now)];
    let end = 0;
    return timer.phases.filter(phase => {
        end += phase.seconds * MS;
        return phase.kind === 'work' && end > from && end <= to;
    });
};

/**
 * The timer stopped or going on.
 * @param timer - The timer
 * @param now - The time now
 * @returns A new timer
 */
export const withPauseToggled = (timer: HoldTimer, now: number): HoldTimer =>
    ({ ...timer, elapsed: elapsedAt(timer, now), runningSince: timer.runningSince === null ? now : null });

/**
 * The timer at the start of another set.
 * @param timer - The timer
 * @param by - 1 for the next set, −1 for the start of this one, or of the one before within its first two seconds
 * @param now - The time now
 * @returns A new timer, over when there is no next set
 */
export const withSetSkipped = (timer: HoldTimer, by: 1 | -1, now: number): HoldTimer => {
    const RESTART_AFTER = 2 * MS;
    const elapsed = elapsedAt(timer, now);
    const starts: number[] = [];
    let end = 0;
    for (const phase of timer.phases) {
        if (phase.kind !== 'rest') starts.push(end);
        end += phase.seconds * MS;
    }
    const target = by === 1
        ? starts.find(start => start > elapsed) ?? end
        : starts.filter(start => start <= elapsed - RESTART_AFTER).at(-1) ?? 0;
    return { ...timer, elapsed: target, runningSince: timer.runningSince === null ? null : now };
};
