// The water drop's geometry (#257, #368), shared by the drawing and by the water of both platforms.

/** Width of the drawing's own box. */
export const VIEW_WIDTH = 100;
/** Height of the drawing's own box. */
export const VIEW_HEIGHT = 124;
/** The drop's outline, as in the design. */
export const DROP = 'M50 8 C 50 8 93 48 93 79 C 93 103 74 120 50 120 C 26 120 7 103 7 79 C 7 48 50 8 50 8 Z';

/** The waves: one crest and one trough every so many units. */
export const WAVE_LENGTH = 50;
/** How far a wave's curve bends away from the resting level. */
export const WAVE_BEND = 7;
/** How long the front wave takes to drift by one wavelength. */
export const FRONT_WAVE_MS = 2600;
/** The same for the paler wave behind it, which drifts the other way. */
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
