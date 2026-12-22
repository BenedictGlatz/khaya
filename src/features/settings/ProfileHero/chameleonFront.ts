// The chameleon in the profile, seen from the front, as a living figure: now and then it lays its head
// to one side and blinks; poked, it shuts its eyes, gives way to the finger and wobbles back. Head and
// body are one outline, so the head is not turned but the outline bent, the more the higher up. Pure
// arithmetic in the figure's own units (feet on y = 0, up is negative), so it is tested without React.
import { CHAMELEON_FRONT } from '@shared/Chameleon';

/** How it is at one moment. Angles are in degrees, times in seconds. */
export interface FrontState {
    /** How far the head is laid to the right (negative: left), and how fast it moves. */
    tilt: number;
    tiltSpeed: number;
    /** How far it is pressed down (a share of its height), and how fast that changes. */
    press: number;
    pressSpeed: number;
    /** How far the leaf swings behind it. */
    leaf: number;
    leafSpeed: number;
    isHeld: boolean;
    /** The side it gives way to while poked, and the side it lays its head to next: 1 right, -1 left. */
    pokeSide: 1 | -1;
    idleSide: 1 | -1;
    /** How long it still wobbles, keeps its eyes shut, and looks surprised after a poke. */
    wobbleLeft: number;
    shutLeft: number;
    surpriseLeft: number;
    blinkLeft: number;
    nextBlink: number;
    /** How long it still holds its head to the side, and how long until it does again. */
    tiltLeft: number;
    nextTilt: number;
    /** How many pauses it has made: they vary with it. */
    pauses: number;
}

/** What to draw of it. */
export interface FrontPose {
    tilt: number;
    /** For the whole figure: pressed flat and a little wider, its feet staying put. */
    bodyTransform: string;
    /** For the leaf behind it, inside the body's transform. */
    leafTransform: string;
    eyes: 'open' | 'shut' | 'squeezed';
    /** How surprised it looks (0 to 1): wider eyes, smaller pupils. */
    surprise: number;
    /** How far the pupils look aside, in units. */
    lookX: number;
}

/** A point of the drawing. */
export interface FrontPoint {
    x: number;
    y: number;
}

/** Its eyes at rest. */
export const FRONT_EYES: readonly FrontPoint[] = [{ x: 20, y: -44 }, { x: -20, y: -44 }];
export const EYE_RADIUS = 10;
export const PUPIL_RADIUS = 4.5;

// The outline is bent about here; below the lower edge not at all, above the upper edge fully.
const BEND_PIVOT_Y = -20;
const BEND_FROM_Y = -8;
const BEND_FULL_Y = -42;
const LEAF_FOOT = '15 -18';

const IDLE_TILT = 11;
const POKE_TILT = 8;
const POKE_PRESS = 0.13;
const BLINK_SECONDS = 0.13;
const SHUT_AFTER_POKE = 0.32;
const SURPRISE_SECONDS = 0.95;
const WOBBLE_SECONDS = 1.3;
// How the head follows: lazily by itself, springy after a poke (stiffness and damping).
const LAZY = { stiffness: 62, damping: 14.5 } as const;
const SPRINGY = { stiffness: 210, damping: 9.5 } as const;
const PRESS_SPRING = { stiffness: 330, damping: 13 } as const;
const LEAF_SPRING = { stiffness: 150, damping: 8 } as const;
const LONGEST_STEP_SECONDS = 1 / 120;

/** It looks straight ahead and has just been shown. */
export const FRONT_AT_REST: FrontState = {
    tilt: 0, tiltSpeed: 0, press: 0, pressSpeed: 0, leaf: 0, leafSpeed: 0, isHeld: false, pokeSide: 1, idleSide: 1,
    wobbleLeft: 0, shutLeft: 0, surpriseLeft: 0, blinkLeft: 0, nextBlink: 1.4, tiltLeft: 0, nextTilt: 2.2, pauses: 0,
};

// Pauses that never repeat in a way one could notice, yet the same on every run.
const pauseBetween = (shortest: number, longest: number, count: number): number =>
    shortest + (longest - shortest) * Math.abs(Math.sin(count * 2.39 + 0.7));

/**
 * A finger pokes it.
 * @param state - It before
 * @param share - Where the finger is, from 0 (its left edge on the screen) to 1 (its right edge)
 * @returns It, giving way to the other side
 */
export const startPoke = (state: FrontState, share: number): FrontState => ({
    ...state, isHeld: true, pokeSide: share < 0.5 ? 1 : -1, wobbleLeft: WOBBLE_SECONDS, surpriseLeft: 0, blinkLeft: 0, tiltLeft: 0,
    // Even the shortest tap gives it a push one can see.
    pressSpeed: state.pressSpeed + 1,
});

/**
 * The finger lets go: it springs back, opens its eyes in surprise and blinks.
 * @param state - It before
 * @returns It, let go
 */
export const endPoke = (state: FrontState): FrontState => (state.isHeld ? {
    ...state, isHeld: false, wobbleLeft: WOBBLE_SECONDS, shutLeft: SHUT_AFTER_POKE, surpriseLeft: SURPRISE_SECONDS,
    nextBlink: SHUT_AFTER_POKE + SURPRISE_SECONDS, nextTilt: 3.2,
} : state);

const spring = (value: number, speed: number, goal: number, { stiffness, damping }: { stiffness: number; damping: number }, seconds: number): [number, number] => {
    const nextSpeed = speed + ((goal - value) * stiffness - speed * damping) * seconds;
    return [value + nextSpeed * seconds, nextSpeed];
};

const tiltGoal = (state: FrontState): number => {
    if (state.isHeld) return state.pokeSide * POKE_TILT;
    return state.tiltLeft > 0 ? state.idleSide * IDLE_TILT : 0;
};

const stepOnce = (before: FrontState, seconds: number): FrontState => {
    const next = { ...before };
    const less = (left: number): number => Math.max(0, left - seconds);
    next.wobbleLeft = less(next.wobbleLeft);
    next.blinkLeft = less(next.blinkLeft);
    // Surprise starts once the eyes are open again.
    if (next.shutLeft === 0) next.surpriseLeft = less(next.surpriseLeft);
    next.shutLeft = less(next.shutLeft);
    if (!next.isHeld) {
        next.nextBlink = less(next.nextBlink);
        if (next.nextBlink === 0) {
            next.blinkLeft = BLINK_SECONDS;
            next.pauses += 1;
            next.nextBlink = pauseBetween(2.2, 4.8, next.pauses);
        }
        if (next.tiltLeft > 0) {
            next.tiltLeft = less(next.tiltLeft);
            if (next.tiltLeft === 0) next.nextTilt = pauseBetween(3, 6.5, next.pauses);
        } else {
            next.nextTilt = less(next.nextTilt);
            if (next.nextTilt === 0) {
                next.pauses += 1;
                next.idleSide = next.idleSide === 1 ? -1 : 1;
                next.tiltLeft = pauseBetween(1.7, 2.8, next.pauses);
                // It looks at you, and blinks with its head to the side.
                next.nextBlink = 0.75;
            }
        }
    }
    const headSpring = next.isHeld || next.wobbleLeft > 0 ? SPRINGY : LAZY;
    [next.tilt, next.tiltSpeed] = spring(next.tilt, next.tiltSpeed, tiltGoal(next), headSpring, seconds);
    [next.press, next.pressSpeed] = spring(next.press, next.pressSpeed, next.isHeld ? POKE_PRESS : 0, PRESS_SPRING, seconds);
    const leafPull = -next.tiltSpeed * 0.07 + next.pressSpeed * 7;
    [next.leaf, next.leafSpeed] = spring(next.leaf, next.leafSpeed, leafPull, LEAF_SPRING, seconds);
    return next;
};

/**
 * It after some time has passed.
 * @param state - It before
 * @param elapsedMs - The time since the last moment
 * @returns It after
 */
export const stepFront = (state: FrontState, elapsedMs: number): FrontState => {
    const seconds = elapsedMs / 1000;
    const steps = Math.max(1, Math.ceil(seconds / LONGEST_STEP_SECONDS));
    let next = state;
    for (let index = 0; index < steps; index++) next = stepOnce(next, seconds / steps);
    return next;
};

/**
 * How long nothing will move, so that nothing needs to be drawn until then.
 * @param state - It
 * @returns The time until its next blink or tilt in milliseconds, 0 while it moves
 */
export const quietFor = (state: FrontState): number => {
    const isBusy = state.wobbleLeft > 0 || state.shutLeft > 0 || state.surpriseLeft > 0 || state.blinkLeft > 0;
    const isMoving = Math.abs(state.tilt - tiltGoal(state)) > 0.05 || Math.abs(state.tiltSpeed) > 0.1
        || Math.abs(state.press - (state.isHeld ? POKE_PRESS : 0)) > 0.001 || Math.abs(state.leaf) > 0.1 || Math.abs(state.leafSpeed) > 0.5;
    if (isMoving || (isBusy && !state.isHeld)) return 0;
    // Under the finger nothing happens until it lets go.
    if (state.isHeld) return Infinity;
    return 1000 * Math.min(state.nextBlink, state.tiltLeft > 0 ? state.tiltLeft : state.nextTilt);
};

/**
 * What to draw in a moment.
 * @param state - It
 * @returns The bend of its head, its transforms and its eyes
 */
export const frontPose = (state: FrontState): FrontPose => {
    let eyes: FrontPose['eyes'] = state.blinkLeft > 0 ? 'shut' : 'open';
    if (state.isHeld || state.shutLeft > 0) eyes = 'squeezed';
    const surprise = eyes === 'open' ? Math.min(1, state.surpriseLeft / (SURPRISE_SECONDS / 2)) : 0;
    // Surprised it looks to where the finger was, else a little the way its head leans.
    const lookX = surprise > 0 ? -state.pokeSide * 2.2 * surprise : (state.tilt / IDLE_TILT) * 1.3;
    return {
        tilt: state.tilt,
        bodyTransform: `matrix(${(1 + 0.55 * state.press).toFixed(4)} 0 0 ${(1 - state.press).toFixed(4)} 0 0)`,
        leafTransform: `rotate(${(state.leaf + state.tilt * 0.25).toFixed(2)} ${LEAF_FOOT})`,
        eyes,
        surprise,
        lookX,
    };
};

/**
 * Where a point of the figure is with the head laid to the side.
 * @param point - The point at rest
 * @param tilt - How far, in degrees
 * @returns The point, bent with the outline
 */
export const bendPoint = ({ x, y }: FrontPoint, tilt: number): FrontPoint => {
    const share = Math.min(1, Math.max(0, (BEND_FROM_Y - y) / (BEND_FROM_Y - BEND_FULL_Y)));
    const angle = ((tilt * Math.PI) / 180) * share * share * (3 - 2 * share);
    const up = y - BEND_PIVOT_Y;
    return {
        x: x * Math.cos(angle) - up * Math.sin(angle),
        y: BEND_PIVOT_Y + x * Math.sin(angle) + up * Math.cos(angle),
    };
};

// The outline as points: its path in chameleonArt.ts is one start and then steps from point to point.
const readOutline = (path: string): FrontPoint[] => {
    const numbers = (path.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const points: FrontPoint[] = [];
    let x = 0;
    let y = 0;
    for (let index = 0; index + 1 < numbers.length; index += 2) {
        x += numbers[index] ?? 0;
        y += numbers[index + 1] ?? 0;
        points.push({ x, y });
    }
    return points;
};

/** The leaf (its two halves and the vein) and the feet, as drawn; the outline comes last in the art. */
export const FRONT_LEAF = CHAMELEON_FRONT.body.slice(0, 3);
export const FRONT_FEET = CHAMELEON_FRONT.body.slice(3, -1);
const OUTLINE = readOutline(CHAMELEON_FRONT.body[CHAMELEON_FRONT.body.length - 1]?.d ?? '');

/**
 * Head and body as one outline.
 * @param tilt - How far the head is laid to the side, in degrees
 * @returns The SVG path
 */
export const frontOutline = (tilt: number): string => {
    const points = OUTLINE.map((point) => bendPoint(point, tilt));
    return `M${points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
};

/**
 * A closed eye as a line.
 * @param eye - The eye's place at rest
 * @param tilt - How far the head is laid to the side, in degrees
 * @param isSqueezed - Shut tight by a poke instead of just blinking
 * @returns The SVG path
 */
export const shutEye = (eye: FrontPoint, tilt: number, isSqueezed: boolean): string => {
    // Squeezed, both lines point to the middle of the face.
    const inward = -Math.sign(eye.x);
    const line: readonly FrontPoint[] = isSqueezed
        ? [{ x: -4 * inward, y: -4 }, { x: 3.4 * inward, y: 0 }, { x: -4 * inward, y: 4 }]
        : [{ x: -5, y: -0.6 }, { x: 0, y: 6.2 }, { x: 5, y: -0.6 }];
    const [start, middle, end] = line.map((point) => {
        const bent = bendPoint({ x: eye.x + point.x, y: eye.y + point.y }, tilt);
        return `${bent.x.toFixed(2)} ${bent.y.toFixed(2)}`;
    });
    return isSqueezed ? `M${start}L${middle}L${end}` : `M${start}Q${middle} ${end}`;
};
