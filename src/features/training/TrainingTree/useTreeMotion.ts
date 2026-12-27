import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Workout } from '@core/training';
import { useReducedMotion } from '@shared/useReducedMotion';
import { DONE_MOTION_MS } from '../WorkoutDone';
import { DAY_CHANGE_DELAY_MS, DAY_CHANGE_MS, TICK_MS, TICK_TO_NEXT_MS, tickedAgain, untickLength, untickStart } from './treeMotion';
import type { UntickStart } from './treeMotion';
import type { TreeRow } from './treeRows';
import { useMotionClock } from './useMotionClock';
import type { Motion } from './useMotionClock';

// After a workout the page slides back first.
const RETURN_DELAY_MS = 300;

/** What the tree plays: the change of day, a training ticked, or one taken back, with the workout that was its branch. */
export type TreeMotion = { is: 'dayChange' } | { is: 'tick'; key: string } | { is: 'untick'; key: string; workout: Workout | null; start: UntickStart };

/** What {@link useTreeMotion} works on. */
export interface TreeMotionSource {
    rows: readonly TreeRow[];
    /** The rows of yesterday to play the change of day from, or null. */
    rowsBefore: readonly TreeRow[] | null;
    /** Whether the page is in front; until then everything waits. */
    isShown: boolean;
    onDayChange: () => void;
    /** The row "Done!" shrinks into, if any. */
    landingKey: string | undefined;
}

const isOpenToday = (row: TreeRow): boolean => row.when === 'today' && row.workout === null;

/**
 * Plays the motions of the tree: a tick right with the tap, everything else when its rows change.
 * @param source - See {@link TreeMotionSource}
 * @returns What moves now, null while all is still or motion is reduced, and `tick` for a row that was just tapped
 */
export const useTreeMotion = ({ rows, rowsBefore, isShown, onDayChange, landingKey }: TreeMotionSource): { motion: Motion<TreeMotion> | null; isReduced: boolean; tick: (key: string) => void } => {
    const isReduced = useReducedMotion();
    const { motion, play, peek } = useMotionClock<TreeMotion>();

    useEffect(() => {
        if (!rowsBefore || !isShown) return;
        play({ is: 'dayChange' }, DAY_CHANGE_MS, DAY_CHANGE_DELAY_MS);
        onDayChange();
    // Once for each change of day, whatever else changes meanwhile.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
    }, [rowsBefore !== null && isShown]);

    // A training done in the workout page since the tree was last seen gets its branch in front of the user, as one that is ticked
    // here; and one taken back, wherever, loses it.
    const doneBefore = useRef<readonly TreeRow[] | null>(null);
    useLayoutEffect(() => {
        if (!isShown) return;
        const done = rows.filter(row => row.when === 'today' && row.workout);
        const before = doneBefore.current;
        doneBefore.current = done;
        if (rowsBefore || isReduced) return;
        // The one that "Done!" shrinks into counts as new also when the tree was not seen before, as after a start from Start.
        const added = done.find(({ key, workout }) => !workout?.quick && (before ? !before.some(row => row.key === key) : key === landingKey));
        if (added) {
            play({ is: 'tick', key: added.key }, rows.some(isOpenToday) ? TICK_TO_NEXT_MS : TICK_MS, landingKey ? DONE_MOTION_MS.land : RETURN_DELAY_MS);
            return;
        }
        const removed = before?.find(({ key }) => rows.some(row => row.key === key && isOpenToday(row)));
        if (!removed) return;
        const running = peek();
        // Taken back while it still grows, it turns round where it is.
        const start = untickStart(running?.kind.is === 'tick' && running.kind.key === removed.key ? running.ms : null);
        play({ is: 'untick', key: removed.key, workout: removed.workout, start }, untickLength(start));
    }, [rows, rowsBefore, isShown, isReduced, play, peek, landingKey]);

    const tick = (key: string): void => {
        if (isReduced) return;
        const running = peek();
        const grown = running?.kind.is === 'untick' && running.kind.key === key ? tickedAgain(running.ms, running.kind.start) : 0;
        play({ is: 'tick', key }, rows.some(row => row.key !== key && isOpenToday(row)) ? TICK_TO_NEXT_MS : TICK_MS, -grown);
    };
    return { motion: isReduced ? null : motion, isReduced, tick };
};
