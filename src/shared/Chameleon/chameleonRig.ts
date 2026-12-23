// The chameleon as a figure that turns round and walks (in the accent picker, and when it licks the screen): head and body are one
// outline between worked-out moments of the turn (`chameleonFrames.ts`), the leaf tail, the legs and the
// eyes are worked out from the angle they have turned to, so a turn passes through a real front view.
// Pure arithmetic in the figure's own units: feet on y = 0, up is negative, x = 0 is the turning axis.
import type { ChameleonTone } from './chameleonArt';
import { mixColors } from '@theme/colorMix';
import { CHAMELEON_TURN_FRAMES } from './chameleonFrames';

/** How the figure stands at one moment. It always starts a turn looking right; the picker mirrors it. */
export interface RigPose {
    /** How far it has turned round: 0 looks right, 1 left, in between it is seen from the front. */
    turn: number;
    /** Where the legs are in their step (whole numbers are full cycles), and how much they step (0 to 1). */
    stepPhase: number;
    stepAmount: number;
    /** How far the body is lifted (negative) or lowered. */
    bob: number;
    /** How far the leaf swings, in degrees. */
    sway: number;
    /** How far the tongue is out (0 to 1): the mouth shows only then. */
    tongue: number;
    /** How much it looks down at the colour (0 to 1). */
    look: number;
    /** 1 with the eyes open, 0 closed. */
    eyesOpen: number;
    /** How hard the stretched tongue pulls it along (0 to 1): it leans, widens its eye and sweats. */
    strain: number;
    /** Where the drops of sweat are on their way (whole numbers are full rounds). */
    sweatPhase: number;
}

/** One shape of the figure, ready to paint; lines have round caps and joins. */
export interface RigShape {
    d: string;
    fill: string;
    stroke: string;
    strokeWidth: number;
    /** How far to move it down: the body bobs, the feet stay on the ground. */
    offsetY: number;
}

type Point = readonly [number, number];

const HEAD_X = 11;
const NECK_X = 23;
const HEAD_Y = -55;
// Seen from the front the head sits this much lower.
const HEAD_DROP = 11.5;
// How far the mouth is in front of the head's middle.
const MOUTH_REACH = 27.5;
const MOUTH_Y = -45;
const EYE_RADIUS = 10.4;
const PUPIL_RADIUS = 4.5;
// Pulled along it leans forward by this much of its height, a little lower on its legs; the feet stay.
const LEAN = 0.2;
const CROUCH = 0.05;
// Its eye gets wider and the pupil smaller.
const EYE_WIDENS = 0.13;
const PUPIL_SHRINKS = 0.24;
const SWEAT_COLOR = '#7CC4FF';
// Below this much strain there is no sweat.
const SWEAT_FROM = 0.15;

// The leaf, its foot at 0 0 and its tip up: both edges and the fold between its light and dark half.
const LEAF_SCALE = 0.95;
const LEAF_LENGTH = 66;
const LEAF_LEFT: readonly Point[] = [[0, 0], [-19.4, -9.9], [-25.9, -27.7], [-14, -48.8], [9, -66]];
const LEAF_RIGHT: readonly Point[] = [[0, 0], [20, -7.9], [28.1, -25.1], [21.6, -46.2], [9, -66]];
const LEAF_FOLD: readonly Point[] = [[0, 0], [-1.5, -23.8], [1, -46.2], [9, -66]];
const LEAF_VEIN: readonly Point[] = [[-1.8, 2], [-2.7, -20], [0, -40], [0.3, -20], [1.9, 2]];

/** How far a foot travels in a step, and the share of the step it stands on the ground. */
export const STRIDE = 19;
export const STANCE = 0.62;
// Each leg: how far in front of the axis it stands, its side (1 near, -1 far), its place in the step.
const LEGS: readonly { along: number; side: 1 | -1; offset: number }[] = [
    { along: 17.5, side: 1, offset: 0 },
    { along: -15.5, side: 1, offset: 0.5 },
    { along: 17.5, side: -1, offset: 0.5 },
    { along: -15.5, side: -1, offset: 0 },
];

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/**
 * A soft step from 0 to 1 between two values.
 * @param from - Below this it is 0
 * @param to - Above this it is 1
 * @param value - Where it is now
 * @returns 0 to 1, slow at both ends
 */
export const smoothStep = (from: number, to: number, value: number): number => {
    const share = clamp((value - from) / (to - from), 0, 1);
    return share * share * (3 - 2 * share);
};

const text = (value: number): string => (Math.round(value * 100) / 100).toString();
const pair = (x: number, y: number): string => `${text(x)} ${text(y)}`;

const ellipse = (x: number, y: number, radiusX: number, radiusY: number): string => {
    const arc = `a${text(radiusX)} ${text(radiusY)} 0 1 0 `;
    return `M${pair(x - radiusX, y)}${arc}${text(2 * radiusX)} 0${arc}${text(-2 * radiusX)} 0Z`;
};

const at = (list: readonly number[], index: number): number => list[index] ?? 0;

// Head and body at a moment of the turn, as one soft closed line through the middles of its points.
const bodyOutline = (turn: number): string => {
    const place = clamp(turn, 0, 1) * (CHAMELEON_TURN_FRAMES.length - 1);
    const index = Math.min(CHAMELEON_TURN_FRAMES.length - 2, Math.floor(place));
    const share = place - index;
    const before = CHAMELEON_TURN_FRAMES[index] ?? [];
    const after = CHAMELEON_TURN_FRAMES[index + 1] ?? [];
    const now = before.map((value, position) => value + (at(after, position) - value) * share);
    const count = now.length / 2;
    const middle = (first: number, second: number): string =>
        pair((at(now, 2 * first) + at(now, 2 * second)) / 2, (at(now, 2 * first + 1) + at(now, 2 * second + 1)) / 2);
    let d = `M${middle(0, count - 1)}`;
    for (let point = 0; point < count; point++) {
        d += `Q${pair(at(now, 2 * point), at(now, 2 * point + 1))} ${middle(point, (point + 1) % count)}`;
    }
    return `${d}Z`;
};

// The head looks round first, the body follows.
const yawsAt = (turn: number): { head: number; body: number } => ({
    head: Math.PI * smoothStep(0, 0.84, turn),
    body: Math.PI * smoothStep(0.1, 1, turn),
});

// A smooth line through points (Catmull-Rom as Bézier curves), without its start.
const smoothThrough = (points: readonly Point[]): string => {
    let d = '';
    for (let index = 0; index < points.length - 1; index++) {
        const from = points[index] as Point;
        const to = points[index + 1] as Point;
        const earlier = points[index - 1] ?? from;
        const later = points[index + 2] ?? to;
        d += `C${pair(from[0] + (to[0] - earlier[0]) / 6, from[1] + (to[1] - earlier[1]) / 6)} `
            + `${pair(to[0] - (later[0] - from[0]) / 6, to[1] - (later[1] - from[1]) / 6)} ${pair(to[0], to[1])}`;
    }
    return d;
};

const leafShapes = (yaw: number, sway: number, bob: number, tones: Record<ChameleonTone, string>): RigShape[] => {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const footX = -32.3 * cos + 14 * sin;
    const footY = -32.7 + 13.7 * sin;
    const angle = ((-32 * cos + 22 * sin + sway) * Math.PI) / 180;
    // It turns its other side to the viewer late in the turn, behind the body.
    const width = LEAF_SCALE * (1 - 2 * smoothStep(0.6, 0.92, yaw / Math.PI));
    // The tip follows a little later than the foot, so the leaf bends as it swings.
    const placed = (points: readonly Point[]): Point[] => points.map(([x, y]) => {
        const across = x * width + sway * 0.264 * (y / LEAF_LENGTH) ** 2;
        const up = y * LEAF_SCALE;
        return [footX + across * Math.cos(angle) - up * Math.sin(angle), footY + across * Math.sin(angle) + up * Math.cos(angle)];
    });
    const start = `M${pair(footX, footY)}`;
    const backDown = smoothThrough(placed(LEAF_RIGHT).reverse());
    const vein = placed(LEAF_VEIN).map(([x, y]) => pair(x, y)).join('L');
    const shape = (d: string, color: string, strokeWidth: number): RigShape =>
        ({ d, fill: color, stroke: strokeWidth > 0 ? color : 'none', strokeWidth, offsetY: bob });
    return [
        shape(`${start}${smoothThrough(placed(LEAF_LEFT))}${backDown}Z`, tones.main, 1),
        shape(`${start}${smoothThrough(placed(LEAF_FOLD))}${backDown}Z`, tones.shade, 0.8),
        shape(`M${vein}Z`, tones.dark, 0),
    ];
};

// The legs, far ones first: planted while the body passes over them, lifted while they swing forward.
const legShapes = (yaw: number, pose: RigPose, tones: Record<ChameleonTone, string>): RigShape[] => {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const legs = LEGS.map(({ along, side, offset }) => {
        const phase = (((pose.stepPhase + offset) % 1) + 1) % 1;
        const planted = phase < STANCE;
        const swing = planted ? 0.5 - phase / STANCE : -0.5 + smoothStep(STANCE, 1, phase);
        const lift = planted ? 0 : Math.sin((Math.PI * (phase - STANCE)) / (1 - STANCE));
        const isFront = along > 0;
        const place = along - 2 - side * cos * 6.5;
        const out = side * (isFront ? 9 : 18);
        const depth = along * sin + side * 14 * cos;
        const footX = (place + swing * STRIDE * pose.stepAmount) * cos - out * sin;
        const footY = -4.4 - lift * 5.5 * pose.stepAmount;
        const hipX = (place - (isFront ? 3 : -2) * Math.abs(cos)) * cos - out * 0.7 * sin;
        const hipY = (isFront && side * cos < 0 ? -27 : -20) + pose.bob;
        // A soft tapering leg with a round foot; its top is lost in the body.
        const length = Math.hypot(footX - hipX, footY - hipY) || 1;
        const sideX = -(footY - hipY) / length;
        const sideY = (footX - hipX) / length;
        const kneeX = (hipX + footX) / 2 - swing * 2.5 * pose.stepAmount * cos;
        const kneeY = (hipY + footY) / 2;
        const edge = (x: number, y: number, width: number): string => pair(x + sideX * width, y + sideY * width);
        const d = `M${edge(hipX, hipY, 5.4)}Q${edge(kneeX, kneeY, 4.2)} ${edge(footX, footY, 4.7)}`
            + `A4.7 4.7 0 0 0 ${edge(footX, footY, -4.7)}Q${edge(kneeX, kneeY, -4.2)} ${edge(hipX, hipY, -5.4)}Z`;
        const fill = mixColors(tones.dark, tones.main, smoothStep(-9, 0, depth));
        return { depth, shape: { d, fill, stroke: 'none', strokeWidth: 0, offsetY: 0 } };
    });
    return legs.sort((one, other) => one.depth - other.depth).map((leg) => leg.shape);
};

const headPlace = (turn: number): { x: number; y: number; facing: number } => {
    const yaw = yawsAt(turn);
    return {
        x: NECK_X * Math.cos(yaw.body) + HEAD_X * Math.cos(yaw.head),
        y: HEAD_Y + HEAD_DROP * Math.sin(yaw.head),
        facing: Math.cos(yaw.head),
    };
};

const eyeShapes = (pose: RigPose, tones: Record<ChameleonTone, string>): RigShape[] => {
    const yaw = yawsAt(pose.turn).head;
    const { x: headX, y: headY, facing } = headPlace(pose.turn);
    const sin = Math.sin(yaw);
    const shapes: RigShape[] = [];
    const add = (d: string, fill: string, stroke = 'none', strokeWidth = 0): void => {
        shapes.push({ d, fill, stroke, strokeWidth, offsetY: pose.bob });
    };
    const farFirst: readonly (1 | -1)[] = facing >= 0 ? [-1, 1] : [1, -1];
    for (const side of farFirst) {
        // An eye on the far side of the head is hidden, and gets narrow as it comes round.
        const shown = smoothStep(-8, 4, side * 15 * facing + 5 * sin);
        if (shown < 0.04) continue;
        const x = headX + 6 * facing - side * 20 * sin;
        const y = headY - 3 + sin;
        const radius = EYE_RADIUS * (1 + EYE_WIDENS * pose.strain);
        const pupil = PUPIL_RADIUS * (1 - PUPIL_SHRINKS * pose.strain);
        add(ellipse(x, y, radius * shown, radius), tones.eye);
        if (shown < 0.3) continue;
        if (pose.eyesOpen < 0.5) {
            add(`M${pair(x - 5 * shown, y - 0.6)}Q${pair(x, y + 6)} ${pair(x + 5 * shown, y - 0.6)}`, 'none', tones.ink, 2.7);
        } else {
            add(ellipse(x + (3 + 0.6 * pose.look) * facing * shown, y + 0.2 + 2.8 * pose.look, pupil * shown, pupil * (0.35 + 0.65 * pose.eyesOpen)), tones.ink);
        }
    }
    return shapes;
};

// Two small drops flying off the back of its head, one after the other.
const sweatShapes = (pose: RigPose): RigShape[] => {
    if (pose.strain < SWEAT_FROM) return [];
    const { x: headX, y: headY } = headPlace(pose.turn);
    return [0, 0.5].map((offset) => {
        const way = (((pose.sweatPhase + offset) % 1) + 1) % 1;
        const size = 6 * Math.min(1, 1.3 * pose.strain) * Math.sin(Math.PI * Math.min(1, 0.15 + way * 0.85));
        const x = headX - 21 - 24 * way;
        const y = headY - 15 - 13 * Math.sin(Math.PI * 0.75 * way) + (offset > 0 ? 9 : 0);
        // A drop with its tip pointing back the way it came.
        const d = `M${pair(x + size * 1.9, y + size * 0.7)}C${pair(x + size * 0.9, y - size * 0.2)} ${pair(x + size * 0.5, y - size)} ${pair(x - size * 0.2, y - size)}`
            + `C${pair(x - size * 1.5, y - size)} ${pair(x - size * 1.4, y + size)} ${pair(x - size * 0.1, y + size)}`
            + `C${pair(x + size * 0.6, y + size)} ${pair(x + size, y + size * 0.7)} ${pair(x + size * 1.9, y + size * 0.7)}Z`;
        return { d, fill: SWEAT_COLOR, stroke: 'none', strokeWidth: 0, offsetY: pose.bob };
    });
};

/**
 * Everything to paint for a moment, back to front.
 * @param pose - How the figure stands
 * @param tones - Its colours, from `chameleonTones`
 * @returns The shapes; there are never more than seventeen
 */
export const rigShapes = (pose: RigPose, tones: Record<ChameleonTone, string>): RigShape[] => {
    const bodyYaw = yawsAt(pose.turn).body;
    const head = headPlace(pose.turn);
    const shapes = [
        ...leafShapes(bodyYaw, pose.sway, pose.bob, tones),
        ...legShapes(bodyYaw, pose, tones),
        { d: bodyOutline(pose.turn), fill: tones.main, stroke: 'none', strokeWidth: 0, offsetY: pose.bob },
    ];
    if (pose.tongue > 0.02) {
        const mouth = ellipse(head.x + 15.6 * Math.sign(head.facing), head.y + 9.6, 5, 3.5 * Math.min(1, pose.tongue * 4));
        shapes.push({ d: mouth, fill: tones.deep, stroke: 'none', strokeWidth: 0, offsetY: pose.bob });
    }
    return [...shapes, ...eyeShapes(pose, tones), ...sweatShapes(pose)];
};

/**
 * How the whole figure leans while it is pulled along: its feet stay where they are.
 * @param strain - How hard it is pulled (0 to 1)
 * @returns The SVG transform for the group of all its shapes
 */
export const rigLean = (strain: number): string => `matrix(1 0 ${(-LEAN * strain).toFixed(3)} ${(1 - CROUCH * strain).toFixed(3)} 0 0)`;

/**
 * Where the tongue leaves the mouth, the lean included.
 * @param pose - How the figure stands
 * @returns The place in the figure's own units
 */
export const rigMouth = (pose: Pick<RigPose, 'turn' | 'bob' | 'strain'>): { x: number; y: number } => {
    const yaw = yawsAt(pose.turn);
    const y = MOUTH_Y + HEAD_DROP * Math.sin(yaw.head) + pose.bob;
    return {
        x: NECK_X * Math.cos(yaw.body) + MOUTH_REACH * Math.cos(yaw.head) - LEAN * pose.strain * y,
        y: y * (1 - CROUCH * pose.strain),
    };
};
