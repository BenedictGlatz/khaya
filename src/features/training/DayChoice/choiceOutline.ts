// The outline of a day's key and the choice that opens to its right, as one shape (ADR 0071).
import { DAY_KEY_HEIGHT, DAY_KEY_RADIUS, DAY_KEY_WIDTH } from './DayKey';

/** Between the keys of the other days and the choice. */
export const CHOICE_GAP = 6;
const PANEL_RADIUS = 22;
// Where the key runs into the choice.
const FILLET = 12;

// Nearer than this to a corner of the choice there is no room for the fillet beside it: then both edges are in line.
const CORNER_ROOM = PANEL_RADIUS + FILLET;

/** Where the shape is and how large. */
export interface ChoiceOutline {
    /** The key's left upper corner. */
    x: number;
    y: number;
    /** The right edge of the choice. */
    right: number;
    /** How high the choice is, at least as high as the key and two of its corners. */
    height: number;
    /** How far the key is below the choice's upper edge: 0 in line with it, or as {@link choiceOffset} says. */
    offset: number;
}

/** What of the page is in sight, in the same measure as the key. */
interface Sight {
    top: number;
    bottom: number;
}

/**
 * How far a choice reaches up beside its key: not at all while it fits below, all the way for the last days, and as far as it takes
 * to be seen whole where neither fits.
 * @param y - The key's upper edge
 * @param height - How high the choice is
 * @param sight - What is in sight, or null while that is not known
 * @returns The key's distance from the choice's upper edge
 */
export const choiceOffset = (y: number, height: number, sight: Sight | null): number => {
    if (!sight || y + height <= sight.bottom) return 0;
    const most = height - DAY_KEY_HEIGHT;
    const isAllUp = y - most >= sight.top;
    if (isAllUp) return most;
    const needed = Math.min(y + height - sight.bottom, y - sight.top);
    // Never above the start of the page, where nothing can be scrolled to.
    if (needed < CORNER_ROOM) return y - CORNER_ROOM >= 0 && needed > 0 ? CORNER_ROOM : 0;
    return Math.min(needed, most - CORNER_ROOM);
};

/**
 * The shape as a path, clockwise from the key's outer corner.
 * @param outline - See {@link ChoiceOutline}
 * @returns The path's data
 */
export const choiceOutline = ({ x, y, right, height, offset }: ChoiceOutline): string => {
    const left = x + DAY_KEY_WIDTH + CHOICE_GAP;
    const top = y - offset;
    const bottom = top + height;
    const keyBottom = y + DAY_KEY_HEIGHT;
    const [key, panel] = [DAY_KEY_RADIUS, PANEL_RADIUS];
    const arc = (radius: number, toX: number, toY: number, isInward = false): string => `A${radius} ${radius} 0 0 ${isInward ? 0 : 1} ${toX} ${toY}`;
    // From the key to the choice, in line with its edge or with a fillet up or down to its corner.
    const above = offset === 0 ? '' : `H${left - FILLET}${arc(FILLET, left, y - FILLET, true)}V${top + panel}${arc(panel, left + panel, top)}`;
    const below = bottom === keyBottom ? '' : `H${left + panel}${arc(panel, left, bottom - panel)}V${keyBottom + FILLET}${arc(FILLET, left - FILLET, keyBottom, true)}`;
    return `M${x + key} ${y}${above}H${right - panel}${arc(panel, right, top + panel)}V${bottom - panel}${arc(panel, right - panel, bottom)}`
        + `${below}H${x + key}${arc(key, x, keyBottom - key)}V${y + key}${arc(key, x + key, y)}Z`;
};
