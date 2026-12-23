// What the pictures of a lick have in common: places on the screen, shapes ready to paint, and small
// arithmetic. Everything is in points of the screen, with 0 0 at its top left. No React.

/** A place on the screen, or a way from one place to another. */
export interface ScreenPoint {
    x: number;
    y: number;
}

/** One shape, ready to paint; lines have round caps and joins. */
export interface StageShape {
    /** Stays the same from one moment to the next, so only what changes is painted again. */
    key: string;
    d: string;
    /** `none` for a line. */
    fill: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    /** Of the area alone, not of its line. */
    fillOpacity?: number;
    strokeOpacity?: number;
    transform?: string;
}

/** Where everything is while the chameleon licks the screen. */
export interface LickStage {
    width: number;
    height: number;
    /** Where the chameleon's feet are, and how many points one unit of its drawing is. */
    feet: ScreenPoint;
    unit: number;
    /** Where the tongue hits the glass. */
    target: ScreenPoint;
}

/**
 * Between two values, `share` of the way.
 * @param from - The value at the start
 * @param to - The value at the end
 * @param share - How far between them (0 to 1)
 * @returns The value there
 */
export const lerp = (from: number, to: number, share: number): number => from + (to - from) * share;

/**
 * Kept between 0 and 1.
 * @param value - Any number
 * @returns The nearest number from 0 to 1
 */
export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * 0 below `from`, 1 above `to`, soft at both ends in between.
 * @param from - Below this it is 0
 * @param to - Above this it is 1
 * @param value - Where it is now
 * @returns 0 to 1
 */
export const smooth = (from: number, to: number, value: number): number => {
    const share = clamp01((value - from) / (to - from));
    return share * share * (3 - 2 * share);
};

/**
 * Shoots a little past 1 and settles there, as something does that snaps into place.
 * @param share - How far in time (0 to 1)
 * @returns How far on the way, a little more than 1 in between
 */
export const backOut = (share: number): number => {
    const left = clamp01(share) - 1;
    return 1 + 2.4 * left ** 3 + 1.4 * left ** 2;
};

/**
 * A number from 0 to 1 that looks random but is always the same for the same index.
 * @param index - Which number
 * @returns 0 to 1
 */
export const scatter = (index: number): number => {
    const value = Math.sin(index * 127.1 + 11.7) * 43758.5453;
    return value - Math.floor(value);
};

const text = (value: number): string => (Math.round(value * 10) / 10).toString();

/**
 * The place at an angle (in radians) and a distance around another.
 * @param centre - The place in the middle
 * @param angle - In radians, 0 to the right
 * @param distance - In points
 * @returns The place
 */
export const around = (centre: ScreenPoint, angle: number, distance: number): ScreenPoint => ({
    x: centre.x + Math.cos(angle) * distance,
    y: centre.y + Math.sin(angle) * distance,
});

/**
 * A line through points, straight from one to the next.
 * @param points - The points in their order
 * @param isClosed - Whether it goes back to the first one
 * @returns The SVG path, empty without points
 */
export const linePath = (points: readonly ScreenPoint[], isClosed = false): string =>
    points.length === 0 ? '' : `M${points.map(({ x, y }) => `${text(x)} ${text(y)}`).join('L')}${isClosed ? 'Z' : ''}`;

/**
 * A full circle.
 * @param centre - Its middle
 * @param radius - In points
 * @returns The SVG path
 */
export const circlePath = (centre: ScreenPoint, radius: number): string =>
    `M${text(centre.x - radius)} ${text(centre.y)}a${text(radius)} ${text(radius)} 0 1 0 ${text(2 * radius)} 0a${text(radius)} ${text(radius)} 0 1 0 ${text(-2 * radius)} 0Z`;

/**
 * A closed line around a middle, its distance worked out for every angle.
 * @param centre - The middle
 * @param distanceAt - The distance for an angle in radians
 * @param steps - From how many points it is made
 * @returns The SVG path
 */
export const roundPath = (centre: ScreenPoint, distanceAt: (angle: number) => number, steps = 96): string =>
    linePath(Array.from({ length: steps }, (_, index) => {
        const angle = (2 * Math.PI * index) / steps;
        return around(centre, angle, distanceAt(angle));
    }), true);

/**
 * The SVG transform that puts something at a place, turned (in degrees) and scaled.
 * @param place - Where its 0 0 goes
 * @param scale - Its size, 1 as drawn
 * @param turn - In degrees
 * @returns The SVG transform
 */
export const placed = (place: ScreenPoint, scale = 1, turn = 0): string =>
    `translate(${text(place.x)} ${text(place.y)}) rotate(${text(turn)}) scale(${(Math.round(scale * 1000) / 1000).toString()})`;
