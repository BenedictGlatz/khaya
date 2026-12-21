// The chameleon of the accent picker as a turning figure (#334): its tail, legs, body and head each
// turn round on their own, about an upright axis, so a turn passes through a real front view
// instead of a side view squeezed flat. Every part is worked out from the angle it has turned to
// (its yaw: 0 looks right, π looks left, π/2 looks at the viewer) and drawn as plain SVG shapes.
// Pure arithmetic in the figure's own units (a 120-wide box, feet on y = 100), as in the design.
import { mixColors } from '@theme/colorMix';

/** How the figure stands at one moment. */
export interface RigPose {
    /** How far each part has turned: 0 looks right, π left, π/2 at the viewer. */
    headYaw: number;
    bodyYaw: number;
    tailYaw: number;
    /** Where the legs are in their step, in radians, and how much they step (0 to 1). */
    stepPhase: number;
    stepAmount: number;
    /** How far the mouth is open for the tongue (0 to 1). */
    mouthOpen: number;
    /** 1 with the eyes open, 0 blinking. */
    eyesOpen: number;
}

/** The colours the figure is drawn in. */
export interface RigColors {
    /** Its skin, the accent. */
    main: string;
    /** Shade: spots, far legs and outlines. */
    dark: string;
    /** The belly and the white of the eyes. */
    light: string;
    ink: string;
    white: string;
    blush: string;
    mouth: string;
    tongue: string;
}

/** One shape of the figure, ready for an SVG Path. */
export interface RigShape {
    d: string;
    fill: string;
    stroke: string;
    strokeWidth: number;
    opacity: number;
    /** A stroke's dash pattern, or 'none'. */
    dash: string;
}

/** The upright axis the figure turns about, and the ground its feet stand on. */
export const RIG_AXIS_X = 64;
export const RIG_GROUND_Y = 100;

// The body's outline seen from the side, as points ahead of the axis and heights; seen from the
// front it is this share as wide as it is long.
const BODY: readonly (readonly [number, number])[] = [
    [-30, 76], [-30, 58], [-14, 48], [2, 50], [16, 52], [24, 60],
    [24, 72], [24, 86], [10, 92], [-4, 92], [-20, 92], [-30, 88],
];
const BODY_FRONT_WIDTH = 0.74;
// The curled tail; seen from the front it swings out to the side by this share of its length.
const TAIL: readonly (readonly [number, number])[] = [
    [-26, 76], [-44, 74], [-55, 64], [-51, 54], [-48, 46], [-36, 48], [-37, 56], [-38, 61], [-44, 60], [-43, 56],
];
const TAIL_FRONT_SHARE = -0.72;
// The crest on the back of the head, relative to the head's middle.
const CREST: readonly (readonly [number, number])[] = [[-18, -10], [-16, -26], [-2, -32], [10, -22], [4, -20], [0, -16], [-2, -12]];
const HEAD_Y = 58;
const HEAD_RADIUS = 22;
// How far the neck sits ahead of the axis, the head ahead of the neck and the mouth ahead of the head.
const NECK_AHEAD = 13;
const HEAD_AHEAD = 11;
const MOUTH_AHEAD = 13;
const MOUTH_BELOW = 12;
// The legs: front and back, on either side, each in its own part of the step.
const LEGS = [
    { ahead: 21.5, side: 1, hipIn: 5.5, stagger: 4.5, phase: 0 },
    { ahead: 21.5, side: -1, hipIn: 5.5, stagger: 4.5, phase: Math.PI },
    { ahead: -12.5, side: 1, hipIn: -1.5, stagger: 6.5, phase: Math.PI },
    { ahead: -12.5, side: -1, hipIn: -1.5, stagger: 6.5, phase: 0 },
] as const;
const LEG_SIDE = 11;
const LEG_SWING = 4;
const LEG_LIFT = 4;
const HIP_Y = 85;
// The spots on the body (ahead, height, radius) and the smile's arc, in degrees either side of ahead.
const SPOTS: readonly (readonly [number, number, number])[] = [[-12, 63, 4], [-1, 58, 3], [-18, 73, 3]];
const SMILE_DEGREES = 52;
const SMILE_STEP_DEGREES = 4;
const SMILE_RADIUS = 17;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

// A soft step from 0 at `low` to 1 at `high`.
const smooth = (low: number, high: number, value: number): number => {
    const share = clamp01((value - low) / (high - low));
    return share * share * (3 - 2 * share);
};

// A number for a path, to two decimals.
const n = (value: number): string => (Math.round(value * 100) / 100).toString();

const ellipsePath = (cx: number, cy: number, rx: number, ry: number): string =>
    `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0Z`;
const filled = (d: string, fill: string, opacity = 1): RigShape => ({ d, fill, stroke: 'none', strokeWidth: 0, opacity, dash: 'none' });
const lined = (d: string, stroke: string, strokeWidth: number, opacity = 1, dash = 'none'): RigShape =>
    ({ d, fill: 'none', stroke, strokeWidth, opacity, dash });

const headX = (pose: RigPose): number =>
    RIG_AXIS_X + NECK_AHEAD * Math.cos(pose.bodyYaw) + HEAD_AHEAD * Math.cos(pose.headYaw);

/**
 * Where the figure's mouth is, where the tongue starts.
 * @param pose - How it stands
 * @returns The mouth's place in the figure's units
 */
export const rigMouth = (pose: RigPose): { x: number; y: number } =>
    ({ x: headX(pose) + MOUTH_AHEAD * Math.cos(pose.headYaw), y: HEAD_Y + MOUTH_BELOW });

// The tail follows the body at its root and swings out to the side as it turns.
const tailShapes = (pose: RigPose, colors: RigColors): RigShape[] => {
    const cos = Math.cos(pose.tailYaw);
    const sin = Math.sin(pose.tailYaw);
    const rootCos = Math.cos(pose.bodyYaw);
    const at = (index: number): string => {
        const [ahead, y] = TAIL[index] ?? [0, 0];
        const x = index === 0 ? ahead * rootCos : ahead * cos + ahead * TAIL_FRONT_SHARE * sin;
        return `${n(RIG_AXIS_X + x)} ${n(y)}`;
    };
    const curl = `M${at(0)}C${at(1)} ${at(2)} ${at(3)}C${at(4)} ${at(5)} ${at(6)}`;
    return [
        lined(`${curl}C${at(7)} ${at(8)} ${at(9)}`, colors.main, 9),
        lined(curl, colors.dark, 2, 0.55, '2 6'),
    ];
};

// The four legs, each placed round the axis, stepping, and shaded darker the further back it is.
// Sorted far to near, with whether each is in front of the body.
const legShapes = (pose: RigPose, colors: RigColors): { near: boolean; shapes: RigShape[] }[] => {
    const cos = Math.cos(pose.bodyYaw);
    const sin = Math.sin(pose.bodyYaw);
    const legs = LEGS.map((leg) => {
        const cycle = pose.stepPhase + leg.phase;
        const swing = Math.sin(cycle) * LEG_SWING * pose.stepAmount;
        const lift = Math.max(0, Math.cos(cycle)) * LEG_LIFT * pose.stepAmount;
        const ahead = leg.ahead - leg.side * cos * leg.stagger;
        const side = leg.side * LEG_SIDE;
        // How far towards the viewer the foot is: positive in front of the body.
        const depth = ahead * sin + side * cos;
        const footX = RIG_AXIS_X + (ahead + swing) * cos - side * sin;
        const footY = RIG_GROUND_Y - 0.8 + depth * 0.04 - lift;
        const hipX = RIG_AXIS_X + (ahead - leg.hipIn) * cos - side * 0.8 * sin;
        const color = mixColors(colors.dark, colors.main, smooth(-10, 0, depth));
        return {
            near: depth >= 0,
            depth,
            shapes: [
                lined(`M${n(hipX)} ${HIP_Y}L${n(footX - 2 * cos)} ${n(footY - 0.5)}`, color, 7),
                { ...filled(ellipsePath(footX, footY, 6, 3), color), stroke: colors.dark, strokeWidth: 1.5 },
            ],
        };
    });
    legs.sort((first, second) => first.depth - second.depth);
    return legs;
};

// The body: its outline narrowed towards the front view, the belly stripe from the side and the
// round belly from the front, and the spots on whichever flank faces the viewer.
const bodyShapes = (pose: RigPose, colors: RigColors): RigShape[] => {
    const cos = Math.cos(pose.bodyYaw);
    const sin = Math.sin(pose.bodyYaw);
    const width = Math.hypot(cos, BODY_FRONT_WIDTH * sin);
    const outline = BODY.map(([x, y], index) => {
        // Each point and its mirror on the other half of the outline: their middle leans with the turn.
        const [mirroredX, mirroredY] = BODY[(18 - index) % BODY.length] ?? [x, y];
        const evenX = (x - mirroredX) / 2;
        const leanX = (x + mirroredX) / 2;
        return `${n(RIG_AXIS_X + evenX * width + leanX * cos)} ${n((y + mirroredY) / 2 + ((y - mirroredY) / 2) * cos)}`;
    });
    const point = (index: number): string => outline[index] ?? '';
    const shapes = [filled(
        `M${point(0)}C${point(1)} ${point(2)} ${point(3)}C${point(4)} ${point(5)} ${point(6)}C${point(7)} ${point(8)} ${point(9)}C${point(10)} ${point(11)} ${point(0)}Z`,
        colors.main,
    )];
    const stripe = (x: number): string => n(RIG_AXIS_X + x * width - cos);
    shapes.push(lined(`M${stripe(-21)} 84C${stripe(-11)} 91 ${stripe(9)} 91 ${stripe(21)} 84`, colors.light, 5, smooth(0.1, 0.6, Math.abs(cos))));
    if (sin > 0.02) shapes.push(filled(ellipsePath(RIG_AXIS_X + 9 * cos, 81, 11 * sin, 8), colors.light, smooth(0.5, 0.9, sin)));
    for (const side of [1, -1]) {
        for (const [ahead, y, radius] of SPOTS) {
            const seen = smooth(0.3, 0.95, side * cos);
            if (seen > 0.02) shapes.push(filled(ellipsePath(RIG_AXIS_X + ahead * cos - side * 9 * sin, y, radius * seen, radius), colors.dark, 0.35));
        }
    }
    return shapes;
};

// The head: crest from the side, a round dome from the front, cheeks, the smile or the open mouth,
// and the eyes, each shown as far as it faces the viewer, closed while blinking.
const headShapes = (pose: RigPose, colors: RigColors): RigShape[] => {
    const cos = Math.cos(pose.headYaw);
    const sin = Math.sin(pose.headYaw);
    const x = headX(pose);
    const finHeight = smooth(0.15, 0.85, Math.abs(cos));
    const crestAt = (index: number): string => {
        const [ahead, up] = CREST[index] ?? [0, 0];
        return `${n(x + ahead * cos)} ${n(HEAD_Y - 10 + (up + 10) * finHeight)}`;
    };
    const dome = 18 * smooth(0, 0.8, sin);
    const domeTop = n(HEAD_Y - 20 - 9 * smooth(0.1, 0.8, sin));
    const shapes = [
        filled(`M${crestAt(0)}C${crestAt(1)} ${crestAt(2)} ${crestAt(3)}C${crestAt(4)} ${crestAt(5)} ${crestAt(6)}Z`, colors.main),
        filled(`M${n(x - dome)} ${HEAD_Y - 12}C${n(x - dome)} ${HEAD_Y - 24} ${n(x - dome * 0.35)} ${domeTop} ${n(x)} ${domeTop}C${n(x + dome * 0.35)} ${domeTop} ${n(x + dome)} ${HEAD_Y - 24} ${n(x + dome)} ${HEAD_Y - 12}Z`, colors.main),
        filled(ellipsePath(x, HEAD_Y, HEAD_RADIUS + 1.5 * sin, HEAD_RADIUS), colors.main),
        lined(`M${n(x - 14 * cos)} ${HEAD_Y - 15}C${n(x - 10 * cos)} ${HEAD_Y - 22} ${n(x - 2 * cos)} ${HEAD_Y - 25} ${n(x + 5 * cos)} ${HEAD_Y - 22}`, colors.dark, 2.5, 0.5 * smooth(0.15, 0.6, Math.abs(cos))),
    ];
    for (const side of [1, -1]) {
        const seen = smooth(-6, 6, side * 13 * cos + 5 * sin);
        if (seen > 0.02) shapes.push(filled(ellipsePath(x - 4 * cos - side * 14 * sin, HEAD_Y + 11, 3.6 * seen, 3.6), colors.blush, 0.6));
    }

    // The smile: the part of an arc round the head's front that faces the viewer.
    const smile: string[] = [];
    for (let degrees = -SMILE_DEGREES; degrees <= SMILE_DEGREES; degrees += SMILE_STEP_DEGREES) {
        const angle = (degrees * Math.PI) / 180;
        const ahead = SMILE_RADIUS * Math.cos(angle);
        const side = SMILE_RADIUS * Math.sin(angle);
        if (ahead * sin + side * cos < 1) continue;
        smile.push(`${n(x + ahead * cos - side * sin)} ${n(HEAD_Y + 13 - 4 * (degrees / SMILE_DEGREES) ** 2)}`);
    }
    if (smile.length > 1 && pose.mouthOpen < 0.5) shapes.push(lined(`M${smile.join('L')}`, colors.ink, 2.4, 1 - smooth(0, 0.5, pose.mouthOpen)));
    if (pose.mouthOpen > 0.02) {
        const gape = pose.mouthOpen;
        const mouthAt = (ahead: number, down: number): string => `${n(x + ahead * cos)} ${n(HEAD_Y + 11 + (down - 11) * gape)}`;
        shapes.push({ ...filled(`M${mouthAt(7, 9)}L${mouthAt(22, 6)}Q${mouthAt(18, 18)} ${mouthAt(9, 15)}Z`, colors.mouth), stroke: colors.ink, strokeWidth: 2 });
        shapes.push(filled(ellipsePath(x + 13 * cos, HEAD_Y + 12, Math.abs(5 * cos), 2.4 * gape), colors.tongue));
    }

    // The eyes, the far one first.
    const sides = cos >= 0 ? [-1, 1] : [1, -1];
    for (const side of sides) {
        const seen = smooth(-8, 4, side * 15 * cos + 5 * sin);
        if (seen < 0.03) continue;
        const eyeX = x + 5 * cos - side * 15.5 * sin;
        const eyeY = HEAD_Y - 4 - sin;
        const open = pose.eyesOpen > 0.5;
        shapes.push({ ...filled(ellipsePath(eyeX, eyeY, 11 * seen, 11), open ? colors.light : colors.main), stroke: colors.dark, strokeWidth: 2 * Math.min(1, seen * 2) });
        if (seen < 0.25) continue;
        if (!open) {
            shapes.push(lined(`M${n(eyeX - 6 * seen)} ${n(eyeY)}Q${n(eyeX)} ${n(eyeY + 4.5)} ${n(eyeX + 6 * seen)} ${n(eyeY)}`, colors.ink, 2.4));
            continue;
        }
        const pupilX = eyeX + 5 * cos * seen;
        shapes.push(filled(ellipsePath(pupilX, eyeY + 3.5 - sin, 5 * seen, 5), colors.ink));
        shapes.push(filled(ellipsePath(pupilX + (1.5 * cos + 1.2 * sin) * seen, eyeY + 1.7 - sin, 1.7 * seen, 1.7), colors.white));
    }
    return shapes;
};

/**
 * The figure in one pose, back to front: tail, far legs, body, near legs, head.
 * @param pose - How it stands
 * @param colors - What it is drawn in
 * @returns Its shapes in drawing order
 */
export const rigShapes = (pose: RigPose, colors: RigColors): RigShape[] => {
    const legs = legShapes(pose, colors);
    const legsOn = (near: boolean): RigShape[] => legs.filter((leg) => leg.near === near).flatMap((leg) => leg.shapes);
    return [...tailShapes(pose, colors), ...legsOn(false), ...bodyShapes(pose, colors), ...legsOn(true), ...headShapes(pose, colors)];
};
