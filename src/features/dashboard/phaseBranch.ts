/**
 * The branch on the goal-phase card (#243): its shape, and where along it the
 * chameleon stands on a given day. Pure geometry, in the card's drawing units
 * (a 311 × 100 box that the card scales to its width).
 */

/** The drawing box of the branch. */
export const BRANCH_VIEW = { width: 311, height: 100 } as const;

/** A point in the drawing box. */
export interface BranchPoint {
    x: number;
    y: number;
}

type Segment = readonly [BranchPoint, BranchPoint, BranchPoint, BranchPoint];

// The branch as two cubic Bézier segments: a long gentle wave, then a short
// rise to the bud at its tip.
const SEGMENTS: readonly Segment[] = [
    [{ x: 6, y: 82 }, { x: 80, y: 74 }, { x: 160, y: 88 }, { x: 240, y: 79 }],
    [{ x: 240, y: 79 }, { x: 268, y: 76 }, { x: 290, y: 80 }, { x: 303, y: 76 }],
];

/** The same branch as an SVG path. */
export const BRANCH_PATH = 'M6 82 C 80 74 160 88 240 79 C 268 76 290 80 303 76';

// The chameleon walks from here (day 1) to here (the last day), so it never
// hangs off the branch's ends.
const WALK_START_X = 60;
const WALK_END_X = 252;
const SAMPLES_PER_SEGMENT = 60;

/** A point on the branch with how far along the branch it is. */
interface BranchSample extends BranchPoint {
    /** Distance from the branch's start, along the branch. */
    distance: number;
}

const pointOnSegment = (segment: Segment, t: number): BranchPoint => {
    const [p0, p1, p2, p3] = segment;
    const u = 1 - t;
    return {
        x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
};

// Walks the branch once in small steps, adding up the length as it goes.
const sampleBranch = (): BranchSample[] => {
    const samples: BranchSample[] = [];
    let distance = 0;
    let previous: BranchPoint | null = null;
    for (const segment of SEGMENTS) {
        for (let step = 0; step <= SAMPLES_PER_SEGMENT; step += 1) {
            const point = pointOnSegment(segment, step / SAMPLES_PER_SEGMENT);
            if (previous) distance += Math.hypot(point.x - previous.x, point.y - previous.y);
            samples.push({ ...point, distance });
            previous = point;
        }
    }
    return samples;
};

const SAMPLES = sampleBranch();

/** The branch's length along its curve, in drawing units. */
export const BRANCH_LENGTH = SAMPLES[SAMPLES.length - 1]?.distance ?? 0;

/** Where the chameleon stands, and how much of the branch is coloured in behind it. */
export interface BranchSpot extends BranchPoint {
    /** Length of the coloured part of the branch, from its start. */
    filledLength: number;
}

/**
 * The spot on the branch for a point in the phase: day 1 near the left end,
 * the last day near the bud. The branch is coloured in up to the spot, and
 * wholly once the phase is done.
 * @param progress - How far along the phase is, 0 to 1
 * @param done - Whether the phase has reached its end day
 * @returns The point on the branch and the coloured length
 */
export const branchSpot = (progress: number, done: boolean): BranchSpot => {
    const clamped = Math.max(0, Math.min(1, progress));
    const targetX = WALK_START_X + clamped * (WALK_END_X - WALK_START_X);
    // The sample closest to the wanted x; the branch never turns back, so x is enough.
    let closest = SAMPLES[0] ?? { x: 0, y: 0, distance: 0 };
    for (const sample of SAMPLES) {
        if (Math.abs(sample.x - targetX) < Math.abs(closest.x - targetX)) closest = sample;
    }
    return {
        x: closest.x,
        y: closest.y,
        filledLength: done ? BRANCH_LENGTH : Math.max(closest.distance, 1),
    };
};
