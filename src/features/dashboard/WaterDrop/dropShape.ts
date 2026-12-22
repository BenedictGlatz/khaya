// The water drop's geometry (#257, #368), shared by the drawing and by the water of both platforms.

/** Width of the drawing's own box. */
export const VIEW_WIDTH = 100;
/** Height of the drawing's own box. */
export const VIEW_HEIGHT = 124;
/** The drop's outline, as in the design: its tip leans to the right like the chameleon's leaf. */
export const DROP = 'M63.5 5.2C65.4 4.6 66.7 6 66.5 7.9C65.2 21 71.5 31 79 43.5C86.3 55.5 92 66 92 79C92 103.5 73.5 120 50 120C26.5 120 8 103.5 8 79C8 44 38 13.5 63.5 5.2Z';
/** Where its eyes sit. */
export const EYES = [{ x: 31, y: 79 }, { x: 69, y: 79 }] as const;
/** Radius of the white of an eye. */
export const EYE_RADIUS = 11.5;
/** Radius of a pupil. */
export const PUPIL_RADIUS = 5.2;
/** The pupils sit a little to the right of the eye's middle, as the chameleon's do. */
export const PUPIL_OFFSET = { x: 1, y: 0.3 } as const;
/** Strength of the line a closed eye is drawn with. */
export const LID_WIDTH = 3.1;
/** A sparkle around its middle, 10 units to each side. */
export const SPARKLE = 'M0-10Q1.8-1.8 10 0Q1.8 1.8 0 10Q-1.8 1.8-10 0Q-1.8-1.8 0-10Z';
/** Where the two sparkles stand while less motion is asked for. */
export const RESTING_SPARKLES = [{ x: 90, y: 20, size: 1 }, { x: 12, y: 34, size: 0.7 }] as const;

/**
 * An eye closed for a blink: a line that hangs down.
 * @param x - The middle of the eye
 * @param y - The middle of the eye
 * @returns The SVG path
 */
export const blinkingEye = (x: number, y: number): string => `M${x - 6} ${y - 0.7}Q${x} ${y + 7.4} ${x + 6} ${y - 0.7}`;

/**
 * An eye closed for joy: an arc.
 * @param x - The middle of the eye
 * @param y - The middle of the eye
 * @returns The SVG path
 */
export const smilingEye = (x: number, y: number): string => `M${x - 6} ${y + 2.5}Q${x} ${y - 6} ${x + 6} ${y + 2.5}`;

/** The waves: one crest and one trough every so many units. */
export const WAVE_LENGTH = 50;
/** How far a wave's curve bends away from the resting level. */
export const WAVE_BEND = 7;
/** How long the front wave takes to drift by one wavelength. */
export const FRONT_WAVE_MS = 2600;
/** The same for the darker wave behind it, which drifts the other way. */
export const BACK_WAVE_MS = 4100;
/** How long the water takes to rise or sink to a new level. */
export const LEVEL_MS = 350;
/** A strip one wavelength wider than the drop on each side, so it still covers it while drifting. */
export const STRIP_WIDTH = VIEW_WIDTH + 2 * WAVE_LENGTH;

// The water rises from the drop's bottom (y 120) to its tip (y 8). Empty and full it goes a little
// further, so no crest of a wave shows at the bottom and no trough at the tip.
const DROP_BOTTOM = 120;
const DROP_HEIGHT = 112;
const EMPTY_Y = 130;
const FULL_Y = -4;

const wavePath = (): string => {
    const quarter = WAVE_LENGTH / 4;
    const half = WAVE_LENGTH / 2;
    let path = `M0 0 q${quarter} ${-WAVE_BEND} ${half} 0`;
    for (let x = half; x < STRIP_WIDTH; x += half) path += ` t${half} 0`;
    // Deep enough to reach the bottom from the highest level.
    return `${path} V${VIEW_HEIGHT + WAVE_BEND} H0 Z`;
};

/** A strip of water with waves along its top, its resting level at y 0. */
export const WAVE = wavePath();

/**
 * Where the water's surface lies in the drawing.
 * @param fill - How full the drop is, 0 to 1; more counts as full
 * @returns The y of the resting level
 */
export const levelY = (fill: number): number => {
    if (fill <= 0) return EMPTY_Y;
    return fill >= 1 ? FULL_Y : DROP_BOTTOM - fill * DROP_HEIGHT;
};
