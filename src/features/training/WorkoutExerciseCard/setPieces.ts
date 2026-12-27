import { MANY_SETS } from '@core/constants';
import type { LoggedSet } from '@core/training';

// More open sets than this are only counted.
const MOST_OPEN = 2;

/** One thing in the row of an exercise's sets. */
export type SetPiece =
    /** A set by its place: done, the one to do now, or a later one. */
    | { is: 'done' | 'now' | 'later'; index: number }
    /** All sets done so far as one, when there are many; a tap takes the last of them back. */
    | { is: 'allDone'; index: number; count: number }
    /** The later sets as a number. */
    | { is: 'more'; count: number };

/**
 * The place of the set to do now.
 * @param sets - The sets of an exercise
 * @returns The first open one, or −1 when all are done
 */
export const setToDo = (sets: readonly LoggedSet[]): number => sets.findIndex(({ at }) => at === null);

/**
 * What stands in the row of an exercise's sets, so that it fits whatever their number.
 * @param sets - The sets
 * @returns The pieces from left to right
 */
export const setPieces = (sets: readonly LoggedSet[]): SetPiece[] => {
    const now = setToDo(sets);
    const all = sets.map((set, index): SetPiece & { index: number } => ({ is: set.at !== null ? 'done' : index === now ? 'now' : 'later', index }));
    if (sets.length < MANY_SETS) return all;

    const done = all.filter(({ is }) => is === 'done');
    const later = all.filter(({ is }) => is === 'later');
    const last = done[done.length - 1];
    return [
        ...(done.length > 1 && last ? [{ is: 'allDone' as const, index: last.index, count: done.length }] : done),
        ...all.filter(({ is }) => is === 'now'),
        ...(later.length > MOST_OPEN ? [{ is: 'more' as const, count: later.length }] : later),
    ];
};
