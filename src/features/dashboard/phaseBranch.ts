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

// The branch is one cubic Bézier curve, a single gentle wave up to the bud at its tip.
const START: BranchPoint = { x: 6, y: 82 };
const FIRST_HANDLE: BranchPoint = { x: 105, y: 75.5 };
const SECOND_HANDLE: BranchPoint = { x: 200, y: 87 };
const END: BranchPoint = { x: 303, y: 76 };

// The chameleon walks from here (day 1) to here (the last day), so it never
// hangs off the branch's ends: there its nose is just above the bud.
const WALK_START_X = 60;
const WALK_END_X = 272;
// The coloured part starts under it on day 1, so the hardest day already shows
// a beginning, and reaches the bud on the last day. It gets a little ahead of
// the chameleon on the way, never further than its head.
const FILL_END_X = END.x;
// Half the thickness of the branch where it starts, and how much slimmer it is at the bud.
const HALF_THICKNESS = 4.2;
const HALF_THICKNESS_LOST = 1.4;
const SAMPLE_STEPS = 120;

const pointAt = (t: number): BranchPoint => {
    const u = 1 - t;
    const mix = (axis: 'x' | 'y'): number =>
        u ** 3 * START[axis] + 3 * u * u * t * FIRST_HANDLE[axis] + 3 * u * t * t * SECOND_HANDLE[axis] + t ** 3 * END[axis];
    return { x: mix('x'), y: mix('y') };
};

// Points along the branch, close enough together to find a place on it by its x.
const SAMPLES: readonly BranchPoint[] = Array.from({ length: SAMPLE_STEPS + 1 }, (_, step) => pointAt(step / SAMPLE_STEPS));

/** The end of the coloured part: a round tip as thick as the branch is there. */
export interface BranchFill extends BranchPoint {
    radius: number;
}

/** Where the chameleon stands, and how far the branch is coloured in. */
export interface BranchSpot extends BranchPoint {
    fill: BranchFill;
}

// The sample closest to a wanted x; the branch never turns back, so x is enough.
const sampleAt = (x: number): BranchPoint => {
    let closest = SAMPLES[0] ?? START;
    for (const sample of SAMPLES) {
        if (Math.abs(sample.x - x) < Math.abs(closest.x - x)) closest = sample;
    }
    return closest;
};

/**
 * The spot on the branch for a point in the phase: day 1 near the left end,
 * the last day at the bud. The branch is coloured in from the start to a
 * little ahead of the spot, and up to the bud once the last day is there.
 * @param progress - How far along the phase is, 0 to 1
 * @param done - Whether the phase has reached its end day
 * @returns The point on the branch, and where the coloured part ends
 */
export const branchSpot = (progress: number, done: boolean): BranchSpot => {
    const clamped = Math.max(0, Math.min(1, progress));
    const spot = sampleAt(WALK_START_X + clamped * (WALK_END_X - WALK_START_X));
    const fill = sampleAt(done ? FILL_END_X : WALK_START_X + clamped * (FILL_END_X - WALK_START_X));
    // As the drawing in phaseBranchArt.ts gets slimmer.
    const along = (fill.x - START.x) / (END.x - START.x);
    const radius = HALF_THICKNESS - HALF_THICKNESS_LOST * along;
    return { x: spot.x, y: spot.y, fill: { x: fill.x, y: fill.y, radius } };
};
