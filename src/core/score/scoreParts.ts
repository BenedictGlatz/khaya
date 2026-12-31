// How points are shared out (#564): a tree of parts, in which a part that cannot be counted leaves its points to its neighbours.
import { SCORE_WEIGHTS, TENTHS_PER_POINT } from '@core/constants/dayScore';

/** A part of the score, by name. */
export type ScoreKey = keyof typeof SCORE_WEIGHTS;

/** What is known about a part: how much of it was reached, or what it consists of. */
export type PartResult =
    /** From 0 to 1; null when the part is switched off or nothing is known, so that it is not counted. */
    | { key: ScoreKey; share: number | null }
    | { key: ScoreKey; parts: readonly PartResult[] };

/** A part with its points, ready to be explained. */
export interface ScorePart {
    key: ScoreKey;
    /** In tenths of a point, such as 13.4. */
    points: number;
    /** The most it could give on this day, with what it took over from parts that are not counted. */
    max: number;
    /** False when it is switched off or nothing is known: it then has no points, and costs none. */
    isCounted: boolean;
    /** What it consists of; empty for the smallest parts. */
    parts: ScorePart[];
}

/**
 * A value between 0 and 1.
 * @param share - Any number
 * @returns The number within the limits, 0 for one that is none
 */
export const clampShare = (share: number): number => (Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 0);

/**
 * How much an amount gives between the point where it gives everything and the one where it gives nothing.
 * @param amount - The amount
 * @param full - From here on, seen from `zero`, it gives everything
 * @param zero - Here it gives nothing; it may lie below or above `full`
 * @returns 0 to 1, in a straight line between the two
 */
export const shareBetween = (amount: number, full: number, zero: number): number => clampShare((amount - zero) / (full - zero));

const isCounted = (result: PartResult): boolean => ('parts' in result ? result.parts.some(isCounted) : result.share !== null);

/**
 * Shares points out among parts by their weight. Those not counted get none, so the others can still reach everything.
 * @param results - What is known about each part
 * @param maxTenths - The points to share out, in tenths
 * @returns The parts in the same order; the most they can give adds up to exactly what was shared out
 */
export const shareOut = (results: readonly PartResult[], maxTenths: number): ScorePart[] => {
    const totalWeight = results.filter(isCounted).reduce((sum, { key }) => sum + SCORE_WEIGHTS[key], 0);
    let weightSoFar = 0;
    let givenSoFar = 0;
    return results.map((result): ScorePart => {
        if (!isCounted(result)) {
            return { key: result.key, points: 0, max: 0, isCounted: false, parts: 'parts' in result ? shareOut(result.parts, 0) : [] };
        }
        // Rounded as a running sum, so that no tenth is lost or added on the way.
        weightSoFar += SCORE_WEIGHTS[result.key];
        const givenNow = Math.round((maxTenths * weightSoFar) / totalWeight);
        const max = givenNow - givenSoFar;
        givenSoFar = givenNow;

        const parts = 'parts' in result ? shareOut(result.parts, max) : [];
        const tenths = 'parts' in result ? tenthsOf(parts) : Math.round(max * clampShare(result.share ?? 0));
        return { key: result.key, points: tenths / TENTHS_PER_POINT, max: max / TENTHS_PER_POINT, isCounted: true, parts };
    });
};

/**
 * What parts give together.
 * @param parts - The parts
 * @returns Their points in tenths, as a whole number
 */
export const tenthsOf = (parts: readonly ScorePart[]): number =>
    parts.reduce((sum, { points }) => sum + Math.round(points * TENTHS_PER_POINT), 0);
