// How the chameleon on the accent band follows the chosen colour (#256, #334): first its tongue
// stretches or shrinks towards the colour; when the colour is behind it, it pulls the tongue in,
// looks round with its head, its body follows and its tail swings after (each a spring of its own,
// so the turn passes through a front view), and when the colour is out of the tongue's reach it
// walks after it, step by step. Then the tongue shoots out again. Pure arithmetic in the drawing's
// own units (the band's 308-wide box), so it is tested without React.

/** One part that turns: where it is and how fast it turns. */
export interface Swing {
    /** Its yaw: 0 looks right, π left. */
    at: number;
    /** Its turning speed, per second. */
    speed: number;
}

/** Where the chameleon is and what it is doing. */
export interface WalkState {
    /** The middle of its body along the band. */
    x: number;
    /** Its walking speed, per second. */
    speed: number;
    /** The way it wants to look: 1 to the right, -1 to the left. */
    facing: 1 | -1;
    head: Swing;
    body: Swing;
    tail: Swing;
    /** Whether it is on its way to a new place. */
    walking: boolean;
    /** Where its legs are in their step, in radians, and how much they step (0 to 1). */
    stepPhase: number;
    stepAmount: number;
    /** How far the tongue is out: 0 in the mouth, 1 at the colour. */
    tongue: number;
    /** Where the tongue aims along the band. */
    tongueX: number;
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
// Walking: top speed, how quickly it gets there, how it slows down on arriving, one step for every
// this many units, and how close counts as arrived.
const WALK_SPEED = 130;
const WALK_EASE = 14;
const ARRIVE_EASE = 7;
const STEP_LENGTH = 14;
const ARRIVED = 0.5;
// The springs turning the head, the body and the tail: the head is quickest, the tail swings after.
const HEAD_STIFFNESS = 17;
const BODY_STIFFNESS = 13;
const TAIL_STIFFNESS = 15;
const TAIL_DAMPING = 0.6;
// Its feet patter while it turns on the spot, this many steps a second.
const TURN_STEPS_PER_SECOND = 19;
// The tongue: seconds to pull it in and to shoot it out, how far the head must look at the colour
// before it shoots, and how far in it must be before the head may turn away.
const TONGUE_IN_SECONDS = 0.09;
const TONGUE_OUT_SECONDS = 0.13;
const TONGUE_FROM_LOOK = 0.96;
const TONGUE_IN_ENOUGH = 0.15;
// The springs are stepped in moments no longer than this, so they stay steady on a slow frame.
const LONGEST_STEP_SECONDS = 1 / 120;
// A spring this close to its goal and this slow has arrived.
const SWING_CLOSE = 4e-3;
const SWING_SLOW = 0.05;
// While the head turns fast past the front, the eyes blink.
const BLINK_TURN_SPEED = 4;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

const yawOf = (facing: 1 | -1): number => (facing === 1 ? 0 : Math.PI);

// How far a part looks the given way: 1 straight that way, -1 the other.
const looks = (swing: Swing, facing: 1 | -1): number => Math.cos(swing.at) * facing;

// One moment of a spring turning a part towards its goal.
const swingTo = (swing: Swing, goal: number, stiffness: number, damping: number, seconds: number): Swing => {
    const speed = swing.speed + (stiffness * stiffness * (goal - swing.at) - 2 * damping * stiffness * swing.speed) * seconds;
    const at = swing.at + speed * seconds;
    return Math.abs(goal - at) < SWING_CLOSE && Math.abs(speed) < SWING_SLOW ? { at: goal, speed: 0 } : { at, speed };
};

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
 * The chameleon standing still at a colour, looking towards the middle of the band, its tongue on
 * the colour: where it starts, and where it is shown when the device asks for less motion.
 * @param targetX - The colour's place along the band
 * @returns It at rest
 */
export const restingState = (targetX: number): WalkState => {
    const place = restingPlace(targetX, targetX < WALK_AREA_WIDTH / 2 ? -1 : 1);
    const still = { at: yawOf(place.facing), speed: 0 };
    return {
        x: place.x, speed: 0, facing: place.facing, head: still, body: still, tail: still,
        walking: false, stepPhase: 0, stepAmount: 0, tongue: 1, tongueX: targetX,
    };
};

// How far the colour is in front of the mouth, looking the given way.
const ahead = (x: number, facing: 1 | -1, targetX: number): number => (targetX - (x + facing * MOUTH_OFFSET)) * facing;

// Whether the tongue can reach the colour from there, looking its way.
const inReach = (x: number, facing: 1 | -1, targetX: number): boolean => {
    const distance = ahead(x, facing, targetX);
    return distance >= MIN_REACH && distance <= MAX_REACH;
};

/**
 * Whether the chameleon has nothing left to do for a colour: it stands, has turned fully and
 * holds the colour with its tongue.
 * @param state - The chameleon
 * @param targetX - The colour's place along the band
 * @returns True when no further step would change it
 */
export const isSettled = (state: WalkState, targetX: number): boolean => {
    const goal = yawOf(state.facing);
    const turned = [state.head, state.body, state.tail].every((swing) => swing.at === goal && swing.speed === 0);
    return !state.walking && state.speed === 0 && state.stepAmount === 0 && turned
        && state.tongue === 1 && state.tongueX === targetX && inReach(state.x, state.facing, targetX);
};

// One short moment: the tongue, the turn, the walk and the legs.
const stepOnce = (state: WalkState, targetX: number, seconds: number): WalkState => {
    let { x, speed, facing, walking, stepPhase, stepAmount, tongue, tongueX } = state;

    // A colour behind the mouth (and in front of it the other way) makes it turn round.
    const otherWay = facing === 1 ? -1 : 1;
    if (ahead(x, facing, targetX) < 0 && ahead(x, otherWay, targetX) >= 0) facing = otherWay;
    let goalX = x;
    if (walking || !inReach(x, facing, targetX)) {
        const goal = restingPlace(targetX, facing);
        facing = goal.facing;
        goalX = goal.x;
        walking = Math.abs(goalX - x) > ARRIVED;
        if (!walking) x = goalX;
    }

    // The tongue shoots out once the head looks at the colour, and is pulled in otherwise.
    const headTurned = looks(state.head, facing) >= TONGUE_FROM_LOOK;
    const canCatch = headTurned && ahead(x, facing, targetX) > 0;
    if (canCatch || tongue === 0) tongueX = targetX;
    tongue = canCatch ? Math.min(1, tongue + seconds / TONGUE_OUT_SECONDS) : Math.max(0, tongue - seconds / TONGUE_IN_SECONDS);

    // Head and body turn only once the tongue is in (or already look the right way); the tail follows the body.
    const mayTurn = tongue <= TONGUE_IN_ENOUGH || headTurned;
    const yaw = yawOf(facing);
    const head = mayTurn ? swingTo(state.head, yaw, HEAD_STIFFNESS, 1, seconds) : state.head;
    const body = mayTurn ? swingTo(state.body, yaw, BODY_STIFFNESS, 1, seconds) : state.body;
    const tail = swingTo(state.tail, body.at, TAIL_STIFFNESS, TAIL_DAMPING, seconds);

    // It walks once its body has mostly turned the way it goes, slowing down as it arrives.
    const turnedShare = clamp((looks(body, facing) - 0.3) / 0.6, 0, 1);
    const distance = goalX - x;
    const wanted = walking ? clamp(distance * ARRIVE_EASE, -WALK_SPEED, WALK_SPEED) * turnedShare : 0;
    speed += (wanted - speed) * Math.min(1, WALK_EASE * seconds);
    if (!walking && Math.abs(speed) < 1) speed = 0;
    const stride = Math.abs(speed * seconds) > Math.abs(distance) ? distance : speed * seconds;
    x += walking ? stride : 0;

    // The legs step while it walks, and patter while it turns on the spot.
    const turning = Math.min(1, Math.abs(body.speed) / 3);
    const pacing = Math.min(1, Math.abs(speed) / 40);
    const wantedSteps = Math.max(turning, walking ? pacing : 0);
    stepAmount += (wantedSteps - stepAmount) * Math.min(1, 16 * seconds);
    if (wantedSteps === 0 && stepAmount < 0.02) stepAmount = 0;
    const stepping = Math.max((Math.abs(stride) / STEP_LENGTH) * Math.PI, turning * TURN_STEPS_PER_SECOND * seconds);
    stepPhase += stepping * (stride * facing < 0 ? -1 : 1);

    return { x, speed, facing, head, body, tail, walking, stepPhase, stepAmount, tongue, tongueX };
};

/**
 * The chameleon after some time has passed, on its way to a colour.
 * @param state - The chameleon before
 * @param targetX - The colour's place along the band
 * @param elapsedMs - The time since the last moment
 * @returns The chameleon after, the same object when nothing changed
 */
export const stepWalk = (state: WalkState, targetX: number, elapsedMs: number): WalkState => {
    if (isSettled(state, targetX)) return state;
    const steps = Math.ceil(elapsedMs / 1000 / LONGEST_STEP_SECONDS);
    let next = state;
    for (let index = 0; index < steps; index++) next = stepOnce(next, targetX, elapsedMs / 1000 / steps);
    return next;
};

/**
 * Whether the eyes are open: they blink while the head swings fast past the front.
 * @param state - The chameleon
 * @returns 1 open, 0 closed
 */
export const eyesOpen = (state: WalkState): number =>
    Math.abs(Math.cos(state.head.at)) < 0.5 && Math.abs(state.head.speed) > BLINK_TURN_SPEED ? 0 : 1;
