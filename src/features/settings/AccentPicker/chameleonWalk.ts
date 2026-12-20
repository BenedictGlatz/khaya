// How the chameleon on the accent band follows the chosen colour (#256): first its tongue stretches
// or shrinks towards the colour, and only when the colour is out of the tongue's reach does it walk
// after it, step by step, turning round when the colour passes behind it. Pure arithmetic in the
// drawing's own units (the band's 308-wide box), so it is tested without React.

/** Where the chameleon is and what it is doing. */
export interface WalkState {
    /** The middle of its body along the band. */
    x: number;
    /** The way it wants to look: 1 to the right, -1 to the left. */
    facing: 1 | -1;
    /** How far it has turned that way: 1 looks right, -1 left, values between are mid-turn. */
    turn: number;
    /** Whether it is on its way to a new place. */
    walking: boolean;
    /** Where its legs are in their step, in radians; it grows with the distance walked. */
    stepPhase: number;
}

/** The width of the drawing the chameleon walks in. */
export const WALK_AREA_WIDTH = 308;
/** The chameleon's drawing is scaled to this share of its own size on the band. */
export const WALK_SCALE = 0.8;
/** How far its mouth is in front of the middle of its body. */
export const MOUTH_OFFSET = 37 * WALK_SCALE;
/** Half its length, tail to snout: it never walks further out than this. */
export const HALF_BODY_LENGTH = 46 * WALK_SCALE;

// The tongue's comfortable length when it stands still, the shortest it bothers with and the
// longest it reaches before the chameleon walks after the colour.
const REST_REACH = 50;
const MIN_REACH = 22;
const MAX_REACH = 110;
// Walking pace and turning speed, per second: a full turn takes a little under half a second.
const WALK_SPEED = 120;
const TURN_SPEED = 4.5;
// One step for every this many units walked, and how close counts as arrived.
const STEP_LENGTH = 14;
const ARRIVED = 0.5;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/**
 * Where the chameleon stands to catch a colour with its tongue at rest: in front of it, looking
 * at it, on the preferred side unless that leaves no room on the band.
 * @param targetX - The colour's place along the band
 * @param preferredFacing - The way it would rather look
 * @returns Its place and the way it looks there
 */
export const restingPlace = (targetX: number, preferredFacing: 1 | -1): { x: number; facing: 1 | -1 } => {
    const placeFor = (facing: 1 | -1): number => targetX - facing * (REST_REACH + MOUTH_OFFSET);
    const fits = (x: number): boolean => x >= HALF_BODY_LENGTH && x <= WALK_AREA_WIDTH - HALF_BODY_LENGTH;
    if (fits(placeFor(preferredFacing))) return { x: placeFor(preferredFacing), facing: preferredFacing };
    const otherFacing = preferredFacing === 1 ? -1 : 1;
    return { x: clamp(placeFor(otherFacing), HALF_BODY_LENGTH, WALK_AREA_WIDTH - HALF_BODY_LENGTH), facing: otherFacing };
};

/**
 * The chameleon standing still at a colour, looking towards the middle of the band: where it
 * starts, and where it is shown when the device asks for less motion.
 * @param targetX - The colour's place along the band
 * @returns It at rest
 */
export const restingState = (targetX: number): WalkState => {
    const place = restingPlace(targetX, targetX < WALK_AREA_WIDTH / 2 ? -1 : 1);
    return { x: place.x, facing: place.facing, turn: place.facing, walking: false, stepPhase: 0 };
};

/**
 * Where the tongue starts: the mouth, which moves along with a turn.
 * @param state - The chameleon
 * @returns The mouth's place along the band
 */
export const mouthX = (state: WalkState): number => state.x + state.turn * MOUTH_OFFSET;

// Whether the tongue can reach the colour from where the chameleon stands, looking its way.
const inReach = (state: WalkState, targetX: number): boolean => {
    const ahead = (targetX - (state.x + state.facing * MOUTH_OFFSET)) * state.facing;
    return ahead >= MIN_REACH && ahead <= MAX_REACH;
};

/**
 * Whether the chameleon has nothing left to do for a colour: it stands, has turned fully and
 * reaches the colour.
 * @param state - The chameleon
 * @param targetX - The colour's place along the band
 * @returns True when no further step would change it
 */
export const isSettled = (state: WalkState, targetX: number): boolean =>
    !state.walking && state.turn === state.facing && inReach(state, targetX);

/**
 * One moment of the chameleon's life: it turns towards the colour, and walks to it when its
 * tongue cannot reach it from where it stands.
 * @param state - The chameleon before
 * @param targetX - The colour's place along the band
 * @param elapsedMs - The time since the last moment
 * @returns The chameleon after, the same object when nothing changed
 */
export const stepWalk = (state: WalkState, targetX: number, elapsedMs: number): WalkState => {
    if (isSettled(state, targetX)) return state;
    const seconds = elapsedMs / 1000;
    let { x, facing, walking, stepPhase } = state;

    if (walking || !inReach(state, targetX)) {
        // A colour behind the mouth makes it turn round; otherwise it keeps looking its way.
        const behind = (targetX - (x + facing * MOUTH_OFFSET)) * facing < 0;
        const goal = restingPlace(targetX, behind ? (facing === 1 ? -1 : 1) : facing);
        facing = goal.facing;
        const distance = goal.x - x;
        const stride = Math.sign(distance) * Math.min(Math.abs(distance), WALK_SPEED * seconds);
        x += stride;
        stepPhase += (Math.abs(stride) / STEP_LENGTH) * Math.PI;
        walking = Math.abs(goal.x - x) > ARRIVED;
        if (!walking) {
            x = goal.x;
            stepPhase = 0;
        }
    }

    // The turn follows the way it looks, at its own pace.
    const turnLeft = facing - state.turn;
    const turn = state.turn + Math.sign(turnLeft) * Math.min(Math.abs(turnLeft), TURN_SPEED * seconds);
    return { x, facing, turn, walking, stepPhase };
};
