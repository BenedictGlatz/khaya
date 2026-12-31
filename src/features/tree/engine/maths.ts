// The small sums every animation of the tree is made of.

/**
 * Keeps a number within limits.
 * @param value - The number
 * @param low - The least it may be
 * @param high - The most it may be
 * @returns The number, or the limit it passed
 */
export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));

/**
 * How much of a stretch of time has passed.
 * @param time - Now
 * @param from - When the stretch begins
 * @param to - When it ends
 * @returns 0 before it, 1 after it, in between the share
 */
export const part = (time: number, from: number, to: number): number => clamp((time - from) / (to - from));

/**
 * Starts and stops gently.
 * @param share - 0 to 1
 * @returns The eased share
 */
export const smooth = (share: number): number => share * share * (3 - 2 * share);

/**
 * Starts fast and comes to rest gently.
 * @param share - 0 to 1
 * @returns The eased share
 */
export const easeOut = (share: number): number => 1 - (1 - share) ** 3;

/**
 * Goes slightly beyond the end and comes back.
 * @param share - 0 to 1
 * @returns The eased share, a little over 1 near the end
 */
export const overshoot = (share: number): number => {
    const left = share - 1;
    return 1 + 2.2 * left * left * left + 1.2 * left * left;
};

/**
 * A spring: runs to 1, swings over it once and comes to rest.
 * @param share - 0 to 1
 * @returns The eased share
 */
export const spring = (share: number): number => {
    if (share <= 0) return 0;
    if (share >= 1) return 1;
    return 1 - Math.exp(-5.2 * share) * Math.cos(8.4 * share) * (1 - share * share * share);
};

/**
 * A value between two others.
 * @param from - The value at 0
 * @param to - The value at 1
 * @param share - 0 to 1
 * @returns The value there
 */
export const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/**
 * Reads a list where the index is known to be inside it.
 * @param values - The list
 * @param index - Which one
 * @returns The value; 0 where there is none
 */
export const at = (values: ArrayLike<number>, index: number): number => values[index] ?? 0;

/**
 * Reads a list as if it were a line: between two values it gives the value in between.
 * @param values - The list, at least two long
 * @param share - Where: 0 is the first value, 1 the last
 * @returns The value there
 */
export const sampleAt = (values: ArrayLike<number>, share: number): number => {
    const place = clamp(share) * (values.length - 1);
    const index = Math.min(values.length - 2, Math.floor(place));
    return mix(at(values, index), at(values, index + 1), place - index);
};

/**
 * Takes a place along one line to the matching place along another, where both have the same marks.
 * @param fromMarks - The marks of the first line, 0 to 1
 * @param toMarks - The marks of the second
 * @param place - The place on the first
 * @returns The place on the second
 */
export const betweenMarks = (fromMarks: readonly number[], toMarks: readonly number[], place: number): number => {
    let index = 1;
    while (index < fromMarks.length - 1 && place > at(fromMarks, index)) index += 1;
    const start = at(fromMarks, index - 1);
    const end = at(fromMarks, index);
    return mix(at(toMarks, index - 1), at(toMarks, index), end > start ? (place - start) / (end - start) : 0);
};

const POINTS_PER_UNIT = 8;

/**
 * Unpacks a list of numbers from the data files: 16 bit whole numbers, eighths of a point, as base64.
 * @param packed - The text
 * @returns The numbers in points
 */
export const unpackPoints = (packed: string): Float32Array => {
    const bytes = atob(packed);
    const values = new Float32Array(bytes.length / 2);
    for (let index = 0; index < values.length; index += 1) {
        const value = bytes.charCodeAt(2 * index) | (bytes.charCodeAt(2 * index + 1) << 8);
        values[index] = (value > 32767 ? value - 65536 : value) / POINTS_PER_UNIT;
    }
    return values;
};
