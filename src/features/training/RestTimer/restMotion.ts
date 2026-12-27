// How the rest moves: the sheet that rises after a set, and its ring that flies into the small capsule. Pure functions of the time,
// so that they can be tested and stopped anywhere. All curves are those of the design.
import { Easing } from 'react-native';
import { between, blend } from '../TrainingTree/treeMotion';

const ARRIVE = Easing.bezier(0.22, 0.9, 0.3, 1);
const FLY = Easing.bezier(0.4, 0, 0.2, 1);
const SINK = Easing.bezier(0.45, 0, 0.7, 0.6);

/** What the rest can be doing: the sheet comes, turns into the capsule and back, or goes; the capsule comes or goes by itself. */
export type RestMotion = 'rise' | 'shrink' | 'grow' | 'sink' | 'settle' | 'appear' | 'vanish';

/** How long each takes, in ms. */
export const REST_MOTION_MS: Readonly<Record<RestMotion, number>> = { rise: 550, shrink: 700, grow: 700, sink: 450, settle: 220, appear: 400, vanish: 200 };

/** The pause after a set before the rest comes, in which the tick is seen to turn. */
export const REST_DELAY_MS = 400;

/** The ring: its radius and line in the sheet, and how small it is in the capsule. */
export const RING_RADIUS = 118;
export const RING_LINE = 16;
export const RING_SHRUNK = 0.11;
// So that the small ring's line is five points wide.
const RING_LINE_SHRUNK = 45;

/** The rest at a moment. */
export interface RestFrame {
    /** The page behind the sheet, 0 to 1 of its shade. */
    dim: number;
    /** How far the sheet is down, 0 in place to 1 out of sight. */
    down: number;
    /** How far the ring is on its way into the capsule. */
    flight: number;
    ringLine: number;
    /** The words and buttons of the sheet, and the large figures, which go with the ring a little. */
    words: number;
    figures: { opacity: number; way: number };
    capsule: { opacity: number; scale: number; drop: number };
    capsuleFigures: number;
}

const BIG: RestFrame = {
    dim: 1, down: 0, flight: 0, ringLine: RING_LINE, words: 1, figures: { opacity: 1, way: 0 }, capsule: { opacity: 0, scale: 1.5, drop: 0 }, capsuleFigures: 0,
};
const SMALL: RestFrame = {
    dim: 0, down: 1, flight: 1, ringLine: RING_LINE_SHRUNK, words: 0, figures: { opacity: 0, way: 1 }, capsule: { opacity: 1, scale: 1, drop: 0 }, capsuleFigures: 1,
};
const CAPSULE_DROP = 26;

const shrinking = (ms: number): RestFrame => {
    const figures = between(ms, 0, 210, FLY);
    const flight = between(ms, 0, 600, FLY);
    const capsule = between(ms, 250, 650, ARRIVE);
    return {
        dim: 1 - between(ms, 50, 500, Easing.linear),
        down: between(ms, 0, 450, SINK),
        flight,
        ringLine: blend(RING_LINE, RING_LINE_SHRUNK, flight),
        words: 1 - between(ms, 0, 160, Easing.linear),
        figures: { opacity: 1 - figures, way: figures },
        capsule: { opacity: capsule, scale: blend(1.5, 1, capsule), drop: 0 },
        capsuleFigures: between(ms, 470, 700, ARRIVE),
    };
};

/**
 * The rest at a moment.
 * @param motion - What it is doing, or null while it stands still
 * @param ms - Milliseconds since that began
 * @param isBig - Whether it stands large or small when nothing moves
 * @returns See {@link RestFrame}
 */
export const restFrame = (motion: RestMotion | null, ms: number, isBig: boolean): RestFrame => {
    switch (motion) {
        case 'rise': {
            const up = between(ms, 0, REST_MOTION_MS.rise, ARRIVE);
            return { ...BIG, dim: Math.min(1, ms / REST_DELAY_MS), down: 1 - up };
        }
        case 'sink': return { ...BIG, dim: 1 - between(ms, 0, REST_MOTION_MS.sink, Easing.linear), down: between(ms, 0, REST_MOTION_MS.sink, SINK) };
        case 'shrink': return shrinking(ms);
        // The same way back.
        case 'grow': return shrinking(REST_MOTION_MS.shrink - ms);
        case 'appear': {
            const way = between(ms, 0, REST_MOTION_MS.appear, ARRIVE);
            return { ...SMALL, capsule: { opacity: way, scale: blend(0.8, 1, way), drop: CAPSULE_DROP * (1 - way) } };
        }
        case 'vanish': return { ...SMALL, capsule: { opacity: 1 - between(ms, 0, REST_MOTION_MS.vanish, Easing.linear), scale: 1, drop: 0 } };
        default: return isBig ? BIG : SMALL;
    }
};

/**
 * How far down the sheet still is from being pulled, while it goes back or away after the finger let go.
 * @param motion - What the sheet is doing
 * @param ms - Milliseconds since that began
 * @param pulled - How far it was pulled when it was let go
 * @returns Points, 0 when it stands still
 */
export const pullLeft = (motion: RestMotion | null, ms: number, pulled: number): number => {
    if (motion === 'settle') return pulled * (1 - between(ms, 0, REST_MOTION_MS.settle, ARRIVE));
    if (motion === 'shrink') return pulled * (1 - between(ms, 0, 450, SINK));
    return 0;
};
