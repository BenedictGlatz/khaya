// The points of a day by where they come from (#563): the parts of the score a user knows by name.
import type { DayScore } from './dayScore';
import type { ScoreKey, ScorePart } from './scoreParts';

/** The parts that are named, in this order. What lies above and below them in the score is left out. */
export const NAMED_PARTS = ['training', 'steps', 'heart', 'food', 'sleep', 'contacts'] as const satisfies readonly ScoreKey[];

/** One of {@link NAMED_PARTS}. */
export type NamedPart = (typeof NAMED_PARTS)[number];

/** What a part gave, and the most it could have given. */
export interface PartPoints {
    key: NamedPart;
    points: number;
    max: number;
}

/** How a day keeps them: points and most of each counted part. */
export type StoredParts = Partial<Record<NamedPart, [points: number, max: number]>> & {
    /** The share of the water's foundation that was drunk, where it was not enough (#622). */
    water?: number;
};

const flat = (parts: readonly ScorePart[]): ScorePart[] => parts.flatMap(part => [part, ...flat(part.parts)]);

/**
 * The named parts of a score. One that is not counted is missing, as the others share its points.
 * @param score - The score of a day
 * @returns Their points, to keep with the day
 */
export const storedPartsOf = (score: DayScore): StoredParts => {
    const parts = flat(score.parts);
    const stored: StoredParts = {};
    for (const key of NAMED_PARTS) {
        const part = parts.find(({ key: name, isCounted }) => name === key && isCounted);
        if (part) stored[key] = [part.points, part.max];
    }
    if (score.foundation.water < 1) stored.water = score.foundation.water;
    return stored;
};

/**
 * Whether too little water took points from a day.
 * @param stored - What the day holds of its parts
 * @returns True when it did
 */
export const lacksWater = (stored: unknown): boolean =>
    typeof stored === 'object' && stored !== null && typeof (stored as Readonly<Record<string, unknown>>).water === 'number';

/**
 * Reads what {@link storedPartsOf} kept.
 * @param stored - What the day holds
 * @returns The parts in their order, or null for a day without them
 */
export const readParts = (stored: unknown): PartPoints[] | null => {
    if (typeof stored !== 'object' || stored === null) return null;
    const entries = stored as Readonly<Record<string, unknown>>;
    const parts = NAMED_PARTS.flatMap((key): PartPoints[] => {
        const entry = entries[key];
        if (!Array.isArray(entry)) return [];
        const [points, max] = entry as unknown[];
        return typeof points === 'number' && typeof max === 'number' && max > 0 ? [{ key, points: Math.max(0, points), max }] : [];
    });
    return parts.length > 0 ? parts : null;
};

/**
 * Adds the parts of several days up.
 * @param days - The parts of each day
 * @returns The sums in the same order, without the parts no day has
 */
export const sumParts = (days: readonly (readonly PartPoints[])[]): PartPoints[] =>
    NAMED_PARTS.flatMap((key): PartPoints[] => {
        const same = days.flatMap(parts => parts.filter(part => part.key === key));
        if (same.length === 0) return [];
        return [{ key, points: same.reduce((sum, { points }) => sum + points, 0), max: same.reduce((sum, { max }) => sum + max, 0) }];
    });

// Rounds values so that they add up to a sum, the largest rests first, and none goes above its cap.
const wholeNumbers = (values: readonly number[], sum: number, caps?: readonly number[]): number[] => {
    const whole = values.map(Math.floor);
    const byRest = values.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest);
    let missing = sum - whole.reduce((total, value) => total + value, 0);
    for (const { index } of byRest) {
        const next = (whole[index] ?? 0) + 1;
        if (missing <= 0 || next > (caps?.[index] ?? Infinity)) continue;
        whole[index] = next;
        missing--;
    }
    return whole;
};

const sumOf = (values: readonly number[]): number => Math.round(values.reduce((sum, value) => sum + value, 0));

/** Anything with points and the most it could have given. */
export interface PointsOfMax {
    points: number;
    max: number;
}

/**
 * Whole numbers to show, which add up to the rounded sum: four times 2.5 is shown as 3 + 3 + 2 + 2, not as 12.
 * @param parts - The parts
 * @param whole - The whole numbers they belong to, when those are already shown: a part's own parts then add up to it
 * @returns The parts with whole points
 */
export const wholeParts = <Part extends PointsOfMax>(parts: readonly Part[], whole?: PointsOfMax): Part[] => {
    const allMax = parts.map(part => part.max);
    const allPoints = parts.map(part => part.points);
    const max = wholeNumbers(allMax, whole?.max ?? sumOf(allMax));
    const points = wholeNumbers(allPoints, whole?.points ?? sumOf(allPoints), max);
    return parts.map((part, index) => ({ ...part, max: max[index] ?? 0, points: Math.min(points[index] ?? 0, max[index] ?? 0) }));
};

/**
 * Where most points are still open.
 * @param parts - The parts
 * @returns The part, or null when none has a whole point left
 */
export const mostOpen = (parts: readonly PartPoints[]): PartPoints | null => {
    const open = [...parts].sort((a, b) => (b.max - b.points) - (a.max - a.points))[0];
    return open && open.max - open.points >= 1 ? open : null;
};
