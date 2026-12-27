// The "Done!" after a workout lies over two pages: it comes on the workout page and ends in the tree. The workout page starts it,
// the layer over the whole app draws it (WorkoutDoneHost), and the tree tells it where today's branch grows.
import { useSyncExternalStore } from 'react';

/** A place in the window, in points. */
export interface WindowPoint {
    x: number;
    y: number;
}

/** A workout that was finished just now, and what to do with it. */
export interface DoneWorkout {
    id: string;
    /** How many sets it had; null when they are not worth counting, as for a run. */
    sets: number | null;
    minutes: number;
    /** Where its last set was ticked off; null when nobody knows, then it comes from the middle. */
    from: WindowPoint | null;
    /** Stores it and opens the tree, both unseen behind the layer. Answers whether that worked. */
    onLeave: () => Promise<boolean>;
    /** The user wants to go on with it after all. */
    onBack: () => void;
}

/** Where it is. */
export interface DoneStage {
    workout: DoneWorkout;
    /** Whether the page behind cannot be seen, or shows again around the shrinking circle. */
    isCovered: boolean;
    /** Where the branch will grow, once the tree has told. */
    spot: WindowPoint | null;
}

let stage: DoneStage | null = null;
const listeners = new Set<() => void>();

const show = (next: DoneStage | null): void => {
    stage = next;
    listeners.forEach(listener => listener());
};

/**
 * Shows "Done!" over the whole app, unless it is there already.
 * @param workout - What was done, and what comes after it
 */
export const celebrateWorkout = (workout: DoneWorkout): void => {
    if (!stage) show({ workout, isCovered: true, spot: null });
};

/**
 * The tree tells where the branch of the workout will grow.
 * @param spot - The middle of its hole
 */
export const tellSpot = (spot: WindowPoint): void => {
    if (stage?.isCovered && !stage.spot) show({ ...stage, spot });
};

/** The circle begins to shrink: the page behind shows, and the tree may move. */
export const uncoverPage = (): void => {
    if (stage?.isCovered) show({ ...stage, isCovered: false });
};

/** It is over. */
export const endCelebration = (): void => {
    if (stage) show(null);
};

const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
};

/**
 * The "Done!" that is on the screen.
 * @returns It, or null
 */
export const useDoneStage = (): DoneStage | null => useSyncExternalStore(subscribe, () => stage, () => stage);
