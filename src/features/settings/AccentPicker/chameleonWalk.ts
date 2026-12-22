// How the chameleon on the accent band follows the chosen colour: its tongue stretches after a colour
// in front of it; for one behind it, it pulls the tongue in and turns round through a front view; for
// one out of reach it walks there, its feet planted while the body passes over them and its leaf
// swinging behind. A tongue stretched too long pulls it along: it hurries, leaning and sweating, and
// takes a breath once it is there. Pure arithmetic in the picker's own 308-wide box, so it is tested without React.
import { STANCE, STRIDE, smoothStep } from './chameleonRig';
import type { RigPose } from './chameleonRig';

/** Where the chameleon is and what it is doing. */
export interface WalkState {
    /** Its turning axis along the band, and its speed per second. */
    x: number;
    speed: number;
    /** The way it looks: 1 to the right, -1 to the left; it changes once a turn is done. */
    facing: 1 | -1;
    /** How far it has turned round (0 to 1), whether it is turning, and whether it turns back again. */
    turn: number;
    isTurning: boolean;
    turnsBack: boolean;
    isWalking: boolean;
    stepPhase: number;
    stepAmount: number;
    bob: number;
    sway: number;
    swaySpeed: number;
    /** How far the tongue is out (0 to 1), and where it aims along the band. */
    tongue: number;
    tongueX: number;
    look: number;
    /** How long the eyes stay closed, how long until the next blink, and its clock, in seconds. */
    blink: number;
    nextBlink: number;
    clock: number;
    /** How hard the stretched tongue pulls it (0 to 1), and whether it still has to catch its breath. */
    strain: number;
    wasPulled: boolean;
    /** How long it still catches its breath with closed eyes, in seconds. */
    relief: number;
    sweatPhase: number;
}

/** The width of the box it walks in, and the share of its own size it is drawn at. */
export const WALK_AREA_WIDTH = 308;
export const WALK_SCALE = 0.72;
/** It never stands closer to the box's sides than this. */
export const WALK_EDGE = 44;

const MOUTH_OFFSET = 50.5 * WALK_SCALE;
// The tongue's length at rest, and the shortest and longest it bothers with before walking.
const REST_REACH = 46;
const MIN_REACH = 26;
const MAX_REACH = 64;
const TOP_SPEED = 78;
// From the first length on the tongue pulls it, at the second as hard as it gets, and it is this much faster.
const PULL_FROM = 72;
const PULL_FULL = 108;
const PULL_SPEED = 92;
// Pulled along, its feet skid: they take steps this much longer than they would by themselves.
const SKID = 0.4;
const STRAIN_IN = 14;
const STRAIN_OUT = 2.4;
const RELIEF_SECONDS = 0.6;
const ARRIVE_EASE = 5.5;
const SPEED_EASE = 9;
const TURN_SECONDS = 0.56;
const TONGUE_OUT_SECONDS = 0.12;
const TONGUE_IN_SECONDS = 0.09;
const TONGUE_IN_ENOUGH = 0.15;
// Past this share of a turn it does not turn back any more.
const LAST_TURN_BACK = 0.45;
const BLINK_SECONDS = 0.13;
// The springs are stepped in moments no longer than this, so they stay steady on a slow frame.
const LONGEST_STEP_SECONDS = 1 / 120;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
const clampToArea = (x: number): number => clamp(x, WALK_EDGE, WALK_AREA_WIDTH - WALK_EDGE);

/**
 * The chameleon standing still, its tongue on a colour, looking from the middle of the band outwards:
 * where it starts, and how it is shown when the device asks for less motion.
 * @param targetX - The colour's place along the band
 * @returns It at rest
 */
export const restingState = (targetX: number): WalkState => {
    const facing = targetX < WALK_AREA_WIDTH / 2 ? -1 : 1;
    return {
        x: clampToArea(targetX - facing * (REST_REACH + MOUTH_OFFSET)), speed: 0, facing,
        turn: 0, isTurning: false, turnsBack: false, isWalking: false,
        stepPhase: 0.2, stepAmount: 0, bob: 0, sway: 0, swaySpeed: 0,
        tongue: 1, tongueX: targetX, look: 1, blink: 0, nextBlink: 2.4, clock: 0,
        strain: 0, wasPulled: false, relief: 0, sweatPhase: 0,
    };
};

const stepOnce = (before: WalkState, targetX: number, seconds: number): WalkState => {
    const next = { ...before, clock: before.clock + seconds };
    // How far the colour is in front of the mouth, looking a given way.
    const ahead = (facing: number): number => (targetX - (next.x + facing * MOUTH_OFFSET)) * facing;
    const wantedX = targetX - next.facing * (REST_REACH + MOUTH_OFFSET);
    // Right under its chin it steps back instead of turning, unless there is no room for that.
    const hasNoRoom = wantedX < WALK_EDGE - 1 || wantedX > WALK_AREA_WIDTH - WALK_EDGE + 1;
    const isBehind = !next.isTurning && ahead(next.facing) < 0 && (ahead(-next.facing) >= 8 || hasNoRoom);

    // The tongue is out while it looks at the colour, and in before it turns.
    if (!next.isTurning && ahead(next.facing) > 0) {
        next.tongueX = targetX;
        next.tongue = Math.min(1, next.tongue + seconds / TONGUE_OUT_SECONDS);
    } else {
        next.tongue = Math.max(0, next.tongue - seconds / TONGUE_IN_SECONDS);
    }

    if (isBehind && next.tongue < TONGUE_IN_ENOUGH && Math.abs(next.speed) < 25) {
        next.isTurning = true;
        next.turn = 0;
        next.isWalking = false;
    }
    if (next.isTurning) {
        // The colour moved back in front of it early in the turn: it turns back the way it came.
        if (next.turn < LAST_TURN_BACK) next.turnsBack = ahead(next.facing) > 6 && ahead(-next.facing) < 0;
        next.turn += ((next.turnsBack ? -1 : 1) * seconds) / TURN_SECONDS;
        if (next.turn >= 1) {
            next.isTurning = false;
            next.facing = next.facing === 1 ? -1 : 1;
            next.turn = 0;
            // The figure is mirrored from here on, and so is the leaf's swing.
            next.sway = -next.sway;
            next.swaySpeed = -next.swaySpeed;
        } else if (next.turn <= 0) {
            next.isTurning = false;
            next.turn = 0;
            next.turnsBack = false;
        }
    }

    // It walks once the colour is out of the tongue's comfortable reach, slowing down as it arrives.
    const goalX = clampToArea(targetX - next.facing * (REST_REACH + MOUTH_OFFSET));
    const distance = ahead(next.facing);
    const mayWalk = !next.isTurning && !isBehind;
    if (mayWalk) {
        if (distance > MAX_REACH || distance < MIN_REACH) next.isWalking = true;
        if (Math.abs(goalX - next.x) < 0.5) next.isWalking = false;
    }
    // A tongue that is out and stretched long pulls it along.
    const wantedStrain = mayWalk && next.tongue === 1 ? smoothStep(PULL_FROM, PULL_FULL, distance) : 0;
    next.strain += (wantedStrain - next.strain) * Math.min(1, (wantedStrain > next.strain ? STRAIN_IN : STRAIN_OUT) * seconds);
    if (wantedStrain === 0 && next.strain < 0.01) next.strain = 0;
    next.sweatPhase += seconds * 1.9;
    if (next.strain > 0.5) next.wasPulled = true;
    if (next.wasPulled && !next.isWalking && next.strain < 0.3) {
        next.wasPulled = false;
        if (mayWalk) {
            next.relief = RELIEF_SECONDS;
            next.nextBlink = Math.max(next.nextBlink, 2);
        }
    }
    next.relief = wantedStrain > 0 || !mayWalk ? 0 : Math.max(0, next.relief - seconds);
    const topSpeed = TOP_SPEED + PULL_SPEED * next.strain;
    const wantedSpeed = next.isWalking && mayWalk ? clamp((goalX - next.x) * ARRIVE_EASE, -topSpeed, topSpeed) : 0;
    next.speed += (wantedSpeed - next.speed) * Math.min(1, SPEED_EASE * seconds);
    if (wantedSpeed === 0 && Math.abs(next.speed) < 0.8) next.speed = 0;
    next.x = clampToArea(next.x + next.speed * seconds);

    // One whole step cycle for exactly the way a planted foot travels, so no foot slides.
    const forward = next.speed * next.facing;
    const turnStep = next.isTurning ? Math.sin(Math.PI * next.turn) : 0;
    const cycleLength = ((STRIDE * WALK_SCALE) / STANCE) * Math.max(0.45, next.stepAmount || 0.45) * (1 + SKID * next.strain);
    next.stepPhase += (forward * seconds) / cycleLength + turnStep * seconds * 3.4;
    const wantedSteps = Math.max(Math.min(1, Math.abs(next.speed) / 38), turnStep * 0.55);
    next.stepAmount += (wantedSteps - next.stepAmount) * Math.min(1, 14 * seconds);
    const breathing = Math.sin(next.clock * 2.4) * 0.35;
    next.bob = -Math.abs(Math.sin(2 * Math.PI * next.stepPhase)) * 1.9 * next.stepAmount + 2.2 * turnStep + breathing
        // A deep breath out.
        + 2.4 * Math.sin((Math.PI * next.relief) / RELIEF_SECONDS);

    // The leaf hangs behind on a spring: it trails while it walks and swings on when it stops.
    const pull = -clamp(forward, -TOP_SPEED * 1.8, TOP_SPEED * 1.8) * 0.14
        + Math.sin(4 * Math.PI * next.stepPhase) * 3.2 * next.stepAmount
        + Math.sin(next.clock * 1.7) * 1.1
        - (next.speed - before.speed) * next.facing * 0.5
        - (next.isTurning ? 16 * Math.sin(2 * Math.PI * next.turn) : 0);
    next.swaySpeed += ((pull - next.sway) * 120 - next.swaySpeed * 9) * seconds;
    next.sway += next.swaySpeed * seconds;

    const wantedLook = !next.isTurning && distance > 0 ? 1 : 0;
    next.look += (wantedLook - next.look) * Math.min(1, 14 * seconds);
    next.nextBlink -= seconds;
    if (next.nextBlink < 0) {
        next.blink = BLINK_SECONDS;
        // Not evenly, or it looks like a machine.
        next.nextBlink = 2.6 + 1.7 * Math.abs(Math.sin(next.clock * 7.3));
    }
    next.blink = Math.max(0, next.blink - seconds);
    return next;
};

/**
 * The chameleon after some time has passed, on its way to a colour.
 * @param state - The chameleon before
 * @param targetX - The colour's place along the band
 * @param elapsedMs - The time since the last moment
 * @returns The chameleon after
 */
export const stepWalk = (state: WalkState, targetX: number, elapsedMs: number): WalkState => {
    const seconds = elapsedMs / 1000;
    const steps = Math.max(1, Math.ceil(seconds / LONGEST_STEP_SECONDS));
    let next = state;
    for (let index = 0; index < steps; index++) next = stepOnce(next, targetX, seconds / steps);
    return next;
};

/**
 * How the figure stands in a moment of the walk.
 * @param state - The chameleon
 * @returns The pose to draw; it looks right, mirror it for `facing` -1
 */
export const walkPose = (state: WalkState): RigPose => {
    // The eyes close while the head swings past the front, and now and then for a blink.
    const closesInTurn = state.isTurning && state.turn > 0.24 && state.turn < 0.5;
    const { turn, stepPhase, stepAmount, bob, sway, tongue, look, strain, sweatPhase } = state;
    // Pulled along it is too busy to blink; once there it catches its breath.
    const blinks = state.blink > 0 && strain < 0.3;
    const eyesOpen = blinks || closesInTurn || state.relief > 0 ? 0 : 1;
    return { turn, stepPhase, stepAmount, bob, sway, tongue, look, strain, sweatPhase, eyesOpen };
};
