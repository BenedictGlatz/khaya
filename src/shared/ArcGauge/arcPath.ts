// The arc's shape from the design: two thirds of a circle, open at the bottom.
/** Degrees the arc sweeps, from its start at the bottom left over the top to the bottom right. */
export const ARC_SWEEP_DEGREES = 240;
/** Where the arc starts, in degrees counted anticlockwise from three o'clock. */
const ARC_START_DEGREES = 210;
/** The share of the arc left free between what meets the target and what goes over it. */
export const ARC_GAP_SHARE = 0.075;
/** An overshoot never starts later than this, so a small one still shows as a stub. */
const ARC_LATEST_OVER_START = 0.96;
/** Below this length nothing is drawn, so rounded caps do not leave a dot. */
const SHORTEST_ARC = 0.001;

/** The circle an arc is drawn on. */
export interface ArcCircle {
    centerX: number;
    centerY: number;
    radius: number;
}

/** The SVG paths of an {@link ArcGauge}: the empty rest, the filled part and the overshoot. */
export interface ArcPaths {
    track: string | null;
    filled: string | null;
    over: string | null;
}

/**
 * The SVG path of a piece of the arc, from one share of its length to another.
 * @param circle - The circle the arc lies on
 * @param from - Where the piece starts, 0 (the arc's start) to 1 (its end)
 * @param to - Where the piece ends, 0 to 1
 * @returns The path, or null when the piece is too short to draw
 */
export const arcPiece = (circle: ArcCircle, from: number, to: number): string | null => {
    if (to - from < SHORTEST_ARC) return null;
    const pointAt = (share: number): string => {
        const angle = ((ARC_START_DEGREES - ARC_SWEEP_DEGREES * share) * Math.PI) / 180;
        const x = circle.centerX + circle.radius * Math.cos(angle);
        const y = circle.centerY - circle.radius * Math.sin(angle);
        return `${x.toFixed(1)} ${y.toFixed(1)}`;
    };
    // SVG needs to know whether the piece is the long way round (over half a circle).
    const isLong = (to - from) * ARC_SWEEP_DEGREES > 180 ? 1 : 0;
    return `M${pointAt(from)} A ${circle.radius} ${circle.radius} 0 ${isLong} 1 ${pointAt(to)}`;
};

/**
 * Splits the arc into what is filled, what is left and what goes over. With
 * an overshoot the whole arc is used: the filled part up to the target's
 * place, a small gap, then the overshoot to the end.
 * @param circle - The circle the arc lies on
 * @param filled - The filled share, 0 to 1 (as `calorieBar` gives it)
 * @param over - The share that is over the target, 0 to 1; 0 when there is none
 * @returns The three paths, each null when there is nothing of it
 */
export const arcPaths = (circle: ArcCircle, filled: number, over: number): ArcPaths => {
    if (over > 0) {
        const split = 1 - over;
        return {
            track: null,
            filled: arcPiece(circle, 0, Math.max(0, split - ARC_GAP_SHARE / 2)),
            over: arcPiece(circle, Math.min(split + ARC_GAP_SHARE / 2, ARC_LATEST_OVER_START), 1),
        };
    }
    const done = Math.min(Math.max(filled, 0), 1);
    return { track: arcPiece(circle, done, 1), filled: arcPiece(circle, 0, done), over: null };
};
