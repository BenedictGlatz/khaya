// What the chameleon on the branch does while nobody touches it: every few seconds it looks around,
// rocks like a leaf in the wind, wags its leaf or has a good stretch, and then stands still again, so
// that a resting Start page has nothing to draw in between. Head and body are one outline, so to move
// its head the outline is bent at the neck. Pure arithmetic in the figure's own units (feet on y = 0,
// up is negative), so it is tested without React.
import { pathPoints } from '@shared/Chameleon';
import type { PathPoint } from '@shared/Chameleon';

/** The things it does, in the order it does them. */
export const IDLE_ACTS = ['look', 'wag', 'rock', 'stretch'] as const;
/** One of the things it does. */
export type IdleAct = (typeof IDLE_ACTS)[number];

/** What it is doing, and for how long already. */
export interface IdleState {
    act: IdleAct;
    /** In seconds. */
    time: number;
}

/** What to draw of it. */
export interface IdlePose {
    /** For the whole figure, its feet staying put. */
    bodyTransform: string;
    /** How far the leaf is turned about its foot, in degrees. */
    leafAngle: number;
    /** How far the head is turned, in degrees: negative lifts it, positive lowers it. */
    headAngle: number;
    /** Where it looks, as the pupil's way from the middle of the eye, and how much it looks there (0 to 1). */
    gaze: { x: number; y: number; share: number };
    isShut: boolean;
}

/** How long each of them takes, in seconds. */
export const IDLE_SECONDS: Record<IdleAct, number> = { look: 3.2, wag: 1.9, rock: 2.8, stretch: 2.2 };

/** It stands as drawn. */
export const STANDING: IdlePose = {
    bodyTransform: 'matrix(1 0 0 1 0 0)', leafAngle: 0, headAngle: 0, gaze: { x: 0, y: 0, share: 0 }, isShut: false,
};

/** The point its head turns about, in the neck. */
export const NECK = { x: 16, y: -42 } as const;
// How far up and forward a point lies decides how much it follows the head: from the first not at all,
// from the second on fully.
const NECK_FROM = 38;
const NECK_TO = 62;
const UP_AND_FORWARD = { x: 0.6, y: -0.8 } as const;

// A soft step from 0 to 1 between two values.
const smoothStep = (from: number, to: number, value: number): number => {
    const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return share * share * (3 - 2 * share);
};

// How far through a part of the act it is: rises from 0 to 1 and falls back again, softly.
const during = (time: number, from: number, to: number, ease: number): number =>
    smoothStep(from, from + ease, time) * (1 - smoothStep(to - ease, to, time));
const wave = (perSecond: number, time: number): number => Math.sin(2 * Math.PI * perSecond * time);

interface Movement {
    /** Sideways lean, and how much it is pressed down (negative: stretched up), as shares of its height. */
    lean?: number;
    press?: number;
    leaf?: number;
    head?: number;
    gaze?: { x: number; y: number; share: number };
    isShut?: boolean;
}

const MOVEMENTS: Record<IdleAct, (time: number) => Movement> = {
    // Up into the air behind it, and then down at the way ahead.
    look: (time) => {
        const up = during(time, 0, 1.6, 0.35);
        const down = during(time, 1.45, 3.2, 0.4);
        return {
            head: -11 * up + 9 * down,
            leaf: -4 * up + 3 * down,
            lean: 0.02 * down - 0.015 * up,
            gaze: up > down ? { x: -3, y: -3.4, share: up } : { x: 3.4, y: 3, share: down },
        };
    },
    // Its leaf wags, and it bounces a little with joy.
    wag: (time) => {
        const share = during(time, 0, 1.9, 0.35);
        return { leaf: 15 * wave(2.3, time) * share, press: 0.028 * (1 - Math.cos(4 * Math.PI * 2.3 * time)) * 0.5 * share, head: -4 * share };
    },
    // Forwards and back, as real chameleons do; head and leaf come a little later.
    rock: (time) => {
        const share = during(time, 0, 2.8, 0.5);
        return { lean: 0.075 * wave(1.05, time) * share, head: 5 * wave(1.05, time - 0.14) * share, leaf: -9 * wave(1.05, time - 0.2) * share };
    },
    // Down first, then as tall as it gets, with its eyes shut.
    stretch: (time) => {
        const down = during(time, 0, 0.95, 0.35);
        const tall = during(time, 0.7, 2.2, 0.45);
        return { press: 0.07 * down - 0.075 * tall, head: 6 * down - 10 * tall, leaf: 6 * down - 12 * tall, lean: -0.02 * tall, isShut: time > 0.45 && time < 1.7 };
    },
};

/**
 * It some time later.
 * @param state - What it was doing
 * @param elapsedMs - The time since then
 * @returns What it does now, or null once it stands still again
 */
export const stepIdle = (state: IdleState, elapsedMs: number): IdleState | null => {
    const time = state.time + elapsedMs / 1000;
    return time < IDLE_SECONDS[state.act] ? { ...state, time } : null;
};

/**
 * How it stands in a moment.
 * @param state - What it does, null while it stands still
 * @param calm - How much it does it (0 to 1); less while it is stroked
 * @returns What to draw
 */
export const idlePose = (state: IdleState | null, calm: number): IdlePose => {
    if (!state || calm <= 0) return STANDING;
    const { lean = 0, press = 0, leaf = 0, head = 0, gaze = STANDING.gaze, isShut = false } = MOVEMENTS[state.act](state.time);
    return {
        bodyTransform: `matrix(${(1 + 0.5 * press * calm).toFixed(4)} 0 ${(-lean * calm).toFixed(4)} ${(1 - press * calm).toFixed(4)} 0 0)`,
        leafAngle: leaf * calm,
        headAngle: head * calm,
        gaze: { ...gaze, share: gaze.share * calm },
        isShut: isShut && calm > 0.5,
    };
};

/**
 * Where a point of head and body is with the head turned.
 * @param point - The point at rest
 * @param headAngle - How far the head is turned, in degrees
 * @returns The point, bent with the outline
 */
export const bendNeck = ({ x, y }: PathPoint, headAngle: number): PathPoint => {
    const share = smoothStep(NECK_FROM, NECK_TO, UP_AND_FORWARD.x * x + UP_AND_FORWARD.y * y);
    const angle = (headAngle * share * Math.PI) / 180;
    const across = x - NECK.x;
    const up = y - NECK.y;
    return { x: NECK.x + across * Math.cos(angle) - up * Math.sin(angle), y: NECK.y + across * Math.sin(angle) + up * Math.cos(angle) };
};

/**
 * The middle of a round shape.
 * @param path - Its SVG path
 * @returns The point halfway between its sides
 */
export const middleOf = (path: string): PathPoint => {
    const points = pathPoints(path);
    const halfway = (values: number[]): number => (Math.min(...values) + Math.max(...values)) / 2;
    return { x: halfway(points.map(({ x }) => x)), y: halfway(points.map(({ y }) => y)) };
};

/**
 * Head and body with the head turned.
 * @param points - The outline at rest
 * @param headAngle - How far the head is turned, in degrees
 * @returns The SVG path
 */
export const bentOutline = (points: readonly PathPoint[], headAngle: number): string =>
    `M${points.map((point) => bendNeck(point, headAngle)).map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
