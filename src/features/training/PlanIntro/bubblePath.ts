// The speech bubble with its tail as one piece, as in the design (round 28).

/** Corners of the bubble, as those of a card. */
export const BUBBLE_RADIUS = 28;

/** Where the bubble is, and the mouth it comes from. */
export interface Bubble {
    x: number;
    y: number;
    width: number;
    height: number;
    mouthX: number;
    mouthY: number;
}

/**
 * The outline of the bubble. Its tail leaves the lower edge to the right of the mouth and bends to it.
 * @param bubble - See {@link Bubble}
 * @returns The path's data
 */
export const bubblePath = ({ x, y, width, height, mouthX, mouthY }: Bubble): string => {
    const r = BUBBLE_RADIUS;
    const right = x + width;
    const bottom = y + height;
    // Where the tail begins and ends on the lower edge.
    const from = mouthX + 66;
    const to = mouthX + 22;
    return `M${x + r} ${y}H${right - r}A${r} ${r} 0 0 1 ${right} ${y + r}V${bottom - r}A${r} ${r} 0 0 1 ${right - r} ${bottom}H${from + 8}`
        + `C${from - 2} ${bottom} ${from - 4} ${bottom + 3} ${from - 10} ${bottom + 9}`
        + `C${from - 24} ${bottom + 24} ${mouthX + 22} ${mouthY - 4} ${mouthX + 4} ${mouthY}`
        + `C${mouthX + 16} ${mouthY - 14} ${to - 2} ${bottom + 22} ${to - 3} ${bottom + 8}`
        + `C${to - 3} ${bottom + 3} ${to - 6} ${bottom} ${to - 14} ${bottom}`
        + `H${x + r}A${r} ${r} 0 0 1 ${x} ${bottom - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
};
