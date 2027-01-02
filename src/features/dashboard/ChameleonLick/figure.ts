// The chameleon while it licks the screen: the turning figure of the accent picker, put where it sat
// on Start, with a mouth that opens towards the viewer. No React.
import { chameleonTones, rigLean, rigMouth, rigShapes } from '@shared/Chameleon';
import type { RigPose } from '@shared/Chameleon';
import { clamp01, placed, smooth } from './stage';
import { stretched } from './suction';
import type { LickStage, ScreenPoint, StageShape } from './stage';

/** How the chameleon looks at one moment. */
export interface FigureState {
    pose: RigPose;
    /** How far it is pressed down on its feet (0 not at all; below 0 it is stretched). */
    press: number;
    /** How far its mouth is open (0 to 1). */
    mouthOpen: number;
    /** Its skin as #RRGGBB. */
    skin: string;
    /** Away from the branch: where its feet are, its size, its turn in degrees, and how it is drawn out in a direction. */
    flight?: { feet: ScreenPoint; size: number; turn: number; stretch?: number; along?: number };
}

// A heart of about 10 units, its middle at 0 0.
const HEART_PATH = 'M0 4.6C-6.2 .4 -5.4 -4.6 -2.4 -4.6C-1 -4.6 -.2 -3.7 0 -2.8C.2 -3.7 1 -4.6 2.4 -4.6C5.4 -4.6 6.2 .4 0 4.6Z';
/** The figure's size, in units of the place it sits on. */
export const FIGURE_SCALE = 0.62;
/** It stands turned this far while it looks at the viewer. */
export const FACING = 0.42;
const MOUTH_INSIDE = '#5B1F2C';
const MOUTH_WIDTH = 6.5;
const MOUTH_HEIGHT = 5.5;
const WIDER = 0.5;

/** Standing still and looking to the right. */
export const RESTING_POSE: RigPose = {
    turn: 0, stepPhase: 0.2, stepAmount: 0, bob: 0, sway: 0, tongue: 0, look: 0, eyesOpen: 1, strain: 0, sweatPhase: 0,
};

/**
 * Where its mouth is on the screen, on its branch or in flight.
 * @param state - How it looks
 * @param stage - Where everything is
 * @returns The place the tongue comes out of
 */
export const mouthPlace = ({ pose, press, flight }: Pick<FigureState, 'pose' | 'press' | 'flight'>, stage: LickStage): ScreenPoint => {
    const mouth = rigMouth(pose);
    const scale = stage.unit * FIGURE_SCALE * (flight?.size ?? 1);
    const feet = flight?.feet ?? stage.feet;
    const turn = ((flight?.turn ?? 0) * Math.PI) / 180;
    const across = scale * mouth.x * (1 + WIDER * press);
    const up = scale * (mouth.y - 1) * (1 - press);
    const place = { x: across * Math.cos(turn) - up * Math.sin(turn), y: across * Math.sin(turn) + up * Math.cos(turn) };
    if (!flight?.stretch) return { x: feet.x + place.x, y: feet.y + place.y };
    const { long, thin } = stretched(flight.stretch);
    const along = ((flight.along ?? 0) * Math.PI) / 180;
    const far = (place.x * Math.cos(along) + place.y * Math.sin(along)) * long;
    const aside = (place.y * Math.cos(along) - place.x * Math.sin(along)) * thin;
    return { x: feet.x + far * Math.cos(along) - aside * Math.sin(along), y: feet.y + far * Math.sin(along) + aside * Math.cos(along) };
};

/**
 * The chameleon at one moment.
 * @param state - How it looks
 * @param stage - Where everything is
 * @returns The shapes to paint, back to front
 */
export const figureShapes = (state: FigureState, stage: LickStage): StageShape[] => {
    const { pose, press, mouthOpen, flight } = state;
    const scale = stage.unit * FIGURE_SCALE;
    let put = flight ? placed(flight.feet, scale * flight.size, flight.turn) : placed(stage.feet, scale);
    if (flight?.stretch) {
        const { long, thin } = stretched(flight.stretch);
        const along = (flight.along ?? 0).toFixed(1);
        put = `${placed(flight.feet)} rotate(${along}) scale(${long.toFixed(3)} ${thin.toFixed(3)}) rotate(-${along}) ${placed({ x: 0, y: 0 }, scale * flight.size, flight.turn)}`.replace('--', '');
    }
    const lean = pose.strain > 0 ? ` ${rigLean(pose.strain)}` : '';
    const transform = `${put} matrix(${(1 + WIDER * press).toFixed(3)} 0 0 ${(1 - press).toFixed(3)} 0 0)`;
    const shapes: StageShape[] = rigShapes(pose, chameleonTones(state.skin)).map((shape, index) => ({
        key: `figure${index}`, d: shape.d, fill: shape.fill, stroke: shape.stroke, strokeWidth: shape.strokeWidth,
        transform: `${transform}${lean} translate(0 ${shape.offsetY.toFixed(2)})`,
    }));
    if (mouthOpen > 0.03) {
        const { x, y } = rigMouth(pose);
        const across = MOUTH_WIDTH * mouthOpen;
        const down = MOUTH_HEIGHT * mouthOpen;
        shapes.push({ key: 'mouth', d: `M${x - across} ${y}a${across} ${down} 0 1 0 ${2 * across} 0a${across} ${down} 0 1 0 ${-2 * across} 0Z`, fill: MOUTH_INSIDE, transform });
    }
    return shapes;
};

// Hearts rising above its head afterwards: how far beside the mouth, and when each one starts.
const HEARTS = [{ x: -16, from: 0 }, { x: 4, from: 0.18 }, { x: 20, from: 0.34 }] as const;
const HEART_SECONDS = 0.8;

/**
 * The hearts it lets rise once its tongue is back.
 * @param mouth - Where its mouth is
 * @param age - Seconds since the first one started
 * @param color - Their colour
 * @returns The shapes to paint
 */
export const heartShapes = (mouth: ScreenPoint, age: number, color: string): StageShape[] =>
    HEARTS.flatMap(({ x, from }, index) => {
        const way = (age - from) / HEART_SECONDS;
        if (way <= 0 || way >= 1) return [];
        return [{
            key: `heart${index}`, d: HEART_PATH, fill: color, opacity: 1 - smooth(0.6, 1, way),
            transform: placed({ x: mouth.x + x, y: mouth.y - 34 - 26 * way }, 1.05 * clamp01(way * 5)),
        }];
    });
