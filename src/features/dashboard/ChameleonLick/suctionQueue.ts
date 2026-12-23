// The order in which the black hole swallows the pieces of the page. Pure arithmetic.
import type { ScreenPoint } from './stage';

/** A piece of the page. */
export interface QueuedPiece {
    middle: ScreenPoint;
    /** Whether it goes in last, whatever its distance. */
    isLast: boolean;
    /** Whether any of it can be seen. */
    isShown: boolean;
}

/**
 * The nearest piece goes in first, the farthest last; what cannot be seen does not hold up the others.
 * @param pieces - All pieces by their number
 * @param hole - Where the hole is
 * @returns Each one's place in the queue: 0 first, 1 last
 */
export const queuePlaces = (pieces: ReadonlyMap<number, QueuedPiece>, hole: ScreenPoint): Map<number, number> => {
    const distance = ({ middle, isLast }: QueuedPiece): number => (isLast ? Infinity : Math.hypot(middle.x - hole.x, middle.y - hole.y));
    const shown = [...pieces].filter(([, piece]) => piece.isShown).sort(([, one], [, other]) => (distance(one) < distance(other) ? -1 : 1));
    return new Map(shown.map(([id], index) => [id, shown.length > 1 ? index / (shown.length - 1) : 1]));
};
