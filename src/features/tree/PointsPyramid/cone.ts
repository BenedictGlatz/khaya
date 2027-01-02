// The shape of the points pyramid (#623): a cone seen from slightly above, with straight flanks and bowed bands. Every
// cut runs along a ray from its tip, so that the pieces look like slices of one body. Pure, and without React.

/** The width the pyramid was drawn for. Others scale it sideways; heights and letters stay as they are. */
export const DRAWN_WIDTH = 390;

/** A cone in a picture. Heights are y positions, from the top down. */
export interface Cone {
    /** The middle, sideways. */
    centre: number;
    /** Where the cone begins. */
    top: number;
    /** What the drawn widths are multiplied with. */
    scale: number;
    /** How much half the width grows with each point of height, and half the width at the top. Without a slope it is a tube. */
    slope: number;
    head: number;
    /** How far a line hangs down in its middle when the cone is {@link BOW_HALF} to each side. */
    bow: number;
}

/** A piece of a band: between two rays, each from 0 (left flank) to 1 (right flank). */
export interface PieceOptions {
    from?: number;
    to?: number;
    /** Radius of the corners. */
    radius?: number;
    /** Space to the neighbouring piece. */
    gap?: number;
}

const BOW_HALF = 180;
const DEFAULT_RADIUS = 11;
// Far enough outside for a clip path to hold everything on one side of a ray.
const OUTSIDE = 40;
// The dome of the tip: where it ends below the top, how round it is there, and how flat.
const DOME_HEIGHT = 20;
const DOME_RISE = 18;
const DOME_SHOULDER = 8;

// Writes coordinates for a path, in tenths of a point.
const point = (...values: number[]): string => values.map(value => Number(value.toFixed(1))).join(' ');

/**
 * Half of the cone's width at a height.
 * @param cone - The cone
 * @param y - The height
 * @returns Half the width
 */
export const halfAt = ({ head, slope, top, scale }: Cone, y: number): number => (head + slope * (y - top)) * scale;

/**
 * How far the line at a height hangs down in its middle; as a curve it is pulled twice as far.
 * @param cone - The cone
 * @param y - The height of the line at the flanks
 * @returns The distance
 */
export const sagAt = (cone: Cone, y: number): number => cone.bow * (halfAt(cone, y) / (BOW_HALF * cone.scale));

/**
 * A point on the bowed line of a height.
 * @param cone - The cone
 * @param ray - From 0 (left flank) to 1 (right flank)
 * @param y - The height of the line at the flanks
 * @returns Its x and y
 */
export const pointAt = (cone: Cone, ray: number, y: number): readonly [x: number, y: number] =>
    [cone.centre + halfAt(cone, y) * (2 * ray - 1), y + 4 * sagAt(cone, y) * ray * (1 - ray)];

// The bowed line of a height from one ray to another, as the end of a path that stands at the first.
const lineTo = (cone: Cone, y: number, from: number, to: number): string => {
    const [startX, startY] = pointAt(cone, from, y);
    const [endX, endY] = pointAt(cone, to, y);
    const slopeAtStart = (4 * sagAt(cone, y) * (1 - 2 * from)) / (2 * halfAt(cone, y));
    const middle = (startX + endX) / 2;
    return `Q${point(middle, startY + slopeAtStart * (middle - startX), endX, endY)}`;
};

/**
 * A piece of the cone between two heights and two rays, with round corners.
 * @param cone - The cone
 * @param upper - The height of its upper line
 * @param lower - The height of its lower line
 * @param options - Its rays, corners and gap, see {@link PieceOptions}; without them the whole band
 * @returns The path
 */
export const piecePath = (cone: Cone, upper: number, lower: number, options: PieceOptions = {}): string => {
    const { from = 0, to = 1, radius = DEFAULT_RADIUS, gap = 0 } = options;
    // Both the gap and the corners are lengths; on a line they are a share of its width.
    const shareOf = (length: number, y: number): number => length / (2 * halfAt(cone, y));
    const leftAt = (y: number): number => (from > 0 ? from + shareOf(gap, y) : 0);
    const rightAt = (y: number): number => (to < 1 ? to - shareOf(gap, y) : 1);
    const cornerAt = (ray: number, y: number): string => point(...pointAt(cone, ray, y));

    // The points of a side where its two corners begin.
    const sideOf = (upperRay: number, lowerRay: number): { begin: string; end: string } => {
        const [upperX, upperY] = pointAt(cone, upperRay, upper);
        const [lowerX, lowerY] = pointAt(cone, lowerRay, lower);
        const share = radius / Math.hypot(lowerX - upperX, lowerY - upperY);
        const along = (distance: number): string => point(upperX + (lowerX - upperX) * distance, upperY + (lowerY - upperY) * distance);
        return { begin: along(share), end: along(1 - share) };
    };
    const left = sideOf(leftAt(upper), leftAt(lower));
    const right = sideOf(rightAt(upper), rightAt(lower));
    const upperCorner = shareOf(radius, upper);
    const lowerCorner = shareOf(radius, lower);
    return [
        `M${left.begin}Q${cornerAt(leftAt(upper), upper)} ${cornerAt(leftAt(upper) + upperCorner, upper)}`,
        lineTo(cone, upper, leftAt(upper) + upperCorner, rightAt(upper) - upperCorner),
        `Q${cornerAt(rightAt(upper), upper)} ${right.begin}L${right.end}`,
        `Q${cornerAt(rightAt(lower), lower)} ${cornerAt(rightAt(lower) - lowerCorner, lower)}`,
        lineTo(cone, lower, rightAt(lower) - lowerCorner, leftAt(lower) + lowerCorner),
        `Q${cornerAt(leftAt(lower), lower)} ${left.end}Z`,
    ].join('');
};

/**
 * The tip of the cone: a dome instead of a point.
 * @param cone - The cone
 * @param lower - The height of its lower line
 * @returns The path
 */
export const tipPath = (cone: Cone, lower: number): string => {
    const { centre, scale, slope, top } = cone;
    const half = halfAt(cone, lower);
    const radius = DEFAULT_RADIUS;
    const corner = radius / (2 * half);
    const domeEnd = top + DOME_HEIGHT;
    const domeHalf = halfAt(cone, domeEnd);
    const shoulder = domeHalf - DOME_SHOULDER * scale;
    const flank = Math.hypot(slope * scale, 1);
    const sideX = half - (radius * slope * scale) / flank;
    const sideY = lower - radius / flank;
    return [
        `M${point(centre - domeHalf, domeEnd)}C${point(centre - shoulder, domeEnd - DOME_RISE, centre + shoulder, domeEnd - DOME_RISE, centre + domeHalf, domeEnd)}`,
        `L${point(centre + sideX, sideY)}Q${point(centre + half, lower, ...pointAt(cone, 1 - corner, lower))}`,
        lineTo(cone, lower, 1 - corner, corner),
        `Q${point(centre - half, lower, centre - sideX, sideY)}Z`,
    ].join('');
};

/**
 * Everything on one side of a ray, to clip a picture with.
 * @param cone - The cone
 * @param ray - From 0 (left flank) to 1 (right flank)
 * @param upper - The height it begins at
 * @param lower - The height it ends at
 * @param side - The side that is kept
 * @returns The path
 */
export const sidePath = (cone: Cone, ray: number, upper: number, lower: number, side: 'left' | 'right'): string => {
    const edge = side === 'left' ? -OUTSIDE : 2 * cone.centre + OUTSIDE;
    return `M${point(edge, upper)}L${point(pointAt(cone, ray, upper)[0], upper)}L${point(pointAt(cone, ray, lower)[0], lower)}L${point(edge, lower)}Z`;
};

// The darker lower lip of a piece: how high it is, and how far it reaches past the flanks.
const LIP_HEIGHT = 6;
const LIP_OVERHANG = 9;
const LIP_DEPTH = 30;

/**
 * The darker lower lip of a band, to be clipped with the band itself.
 * @param cone - The cone
 * @param lower - The height of the band's lower line
 * @returns The path
 */
export const lipPath = (cone: Cone, lower: number): string => {
    const [leftX, y] = pointAt(cone, 0, lower - LIP_HEIGHT);
    const [rightX] = pointAt(cone, 1, lower - LIP_HEIGHT);
    return `M${point(leftX - LIP_OVERHANG, y)}Q${point(cone.centre, y + 2 * sagAt(cone, lower), rightX + LIP_OVERHANG, y)}V${lower + LIP_DEPTH}H${point(leftX - LIP_OVERHANG)}Z`;
};

const WAVE_HEIGHT = 6;
const WAVES = 4;

/**
 * The surface of water in a vessel.
 * @param left - Where it begins
 * @param right - Where it ends
 * @param y - Its height
 * @returns The path of a gentle wave, left open
 */
export const wavePath = (left: number, right: number, y: number): string => {
    const wave = (right - left) / WAVES;
    return `M${point(left, y)}q${point(wave / 2, -WAVE_HEIGHT, wave, 0)}${`t${point(wave, 0)}`.repeat(WAVES - 1)}`;
};

// The ground's upper line, as it was drawn on the width of DRAWN_WIDTH; heights from that line.
const GROUND_LINE = { start: [0, 4], curves: [[50, -6, 90, -5, 140, 1], [230, 5, 290, -1]], end: [350, -2, 390, 3] } as const;

/**
 * A layer of the ground under the pyramid: a soft wave, filled down to a height.
 * @param width - How wide it is
 * @param y - The height of its upper line
 * @param lower - Where it ends below
 * @returns The path
 */
export const groundPath = (width: number, y: number, lower: number): string => {
    const scale = width / DRAWN_WIDTH;
    const at = (values: readonly number[]): string => point(...values.map((value, index) => (index % 2 === 0 ? value * scale : y + value)));
    const [first, second] = GROUND_LINE.curves;
    return `M${at(GROUND_LINE.start)}C${at(first)}S${at(second)} ${at(GROUND_LINE.end)}V${lower}H0Z`;
};
