// Which lick comes next, and when. Pure arithmetic.
import { TONGUE_TIPS } from './tongueTips';
import type { TongueTip } from './tongueTips';

/** What the chameleon can do to the screen: leave a shape on it, break the glass, or tear a black hole. */
export type LickKind = TongueTip | 'glass' | 'blackHole';

/** How often the two special ones come, out of all licks; the six shapes share the rest evenly. */
export const GLASS_SHARE = 0.08;
export const BLACK_HOLE_SHARE = 0.02;

const FEWEST_PATS = 5;
const MOST_PATS = 8;
/** After a lick it leaves the screen alone for this long. */
export const LICK_REST_MS = 60_000;

/**
 * Draws the next lick.
 * @param random - A random number from 0 up to, but not including, 1
 * @param last - The one before, which does not come again right away; null at first
 * @returns The lick
 */
export const drawLick = (random: number, last: LickKind | null): LickKind => {
    if (random < BLACK_HOLE_SHARE) return 'blackHole';
    if (random < BLACK_HOLE_SHARE + GLASS_SHARE) return 'glass';
    const share = (random - BLACK_HOLE_SHARE - GLASS_SHARE) / (1 - BLACK_HOLE_SHARE - GLASS_SHARE);
    const shapes = TONGUE_TIPS.filter((tip) => tip !== last);
    return shapes[Math.min(shapes.length - 1, Math.floor(share * shapes.length))] ?? 'flower';
};

/**
 * How often it wants to be patted until it licks.
 * @param random - A random number from 0 up to, but not including, 1
 * @returns The number of pats
 */
export const patsUntilLick = (random: number): number => FEWEST_PATS + Math.floor(random * (MOST_PATS - FEWEST_PATS + 1));
