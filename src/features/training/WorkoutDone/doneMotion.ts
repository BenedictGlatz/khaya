// How "Done!" moves: a circle grows out of the last tick until it fills the screen, the chameleon leaps for joy on it, and it shrinks
// into the hole in the tree from which the branch then grows. The leaves that fly are in `leafConfetti.ts`. Pure functions of the time,
// so that they can be tested and stopped anywhere. All curves are those of the design.
import { Easing } from 'react-native';
import { between, blend } from '../TrainingTree/treeMotion';

const GROW = Easing.bezier(0.5, 0, 0.3, 1);
const SHRINK = Easing.bezier(0.5, 0, 0.25, 1);
const ARRIVE = Easing.bezier(0.22, 0.9, 0.3, 1);
// Goes a little too far and back.
const POP = Easing.bezier(0.3, 1.5, 0.5, 1);
const UP = Easing.bezier(0.2, 0.8, 0.3, 1);
const DOWN = Easing.bezier(0.5, 0, 0.9, 0.5);
const RECOVER = Easing.out(Easing.quad);
const FADE = Easing.linear;

/** What it can be doing: it comes, shrinks into the tree, goes back to the workout, or fades when there is no tree to go to. */
export type DoneMotion = 'come' | 'land' | 'back' | 'fade';

/** How long each takes, in ms. It comes for as long as the tree may take to answer. */
export const DONE_MOTION_MS: Readonly<Record<DoneMotion, number>> = { come: 4600, land: 670, back: 380, fade: 300 };

/** From when on the page behind is hidden, in ms after it began to come. */
export const COVERED_MS = 600;

/** When it stores the workout and opens the tree behind it, in ms after it began to come; from then on there is no way back. */
export const LEAVE_MS = 3250;

/** When it begins to shrink by itself: by then the tree has settled, and the last leaf has sailed out of the picture. */
export const SHOWN_MS = 3500;

/** The moment that stands for all of it where less motion is wanted: everything has arrived, and the leaves are in the air. */
export const STILL_MS = 1750;

/** The chameleon: how far it is above the ground, squeezed or stretched by its leap. */
export interface LeapFrame {
    opacity: number;
    lift: number;
    scaleX: number;
    scaleY: number;
}

/** A letter of the title. */
export interface LetterFrame {
    opacity: number;
    drop: number;
    scale: number;
    /** In degrees. */
    turn: number;
}

/** What stands on the circle at a moment after it began to come. */
export interface SceneFrame {
    leap: LeapFrame;
    /** The shade under the chameleon, small while it is in the air. */
    shade: { opacity: number; scale: number };
    /** The rays behind it, in degrees of their slow turn. */
    rays: { opacity: number; turn: number };
    detail: { opacity: number; drop: number };
}

/** Everything as a whole at a moment. */
export interface DoneFrame {
    /** The circle, 0 as small as the tick or the hole to 1 over the whole screen. */
    circle: number;
    /** All of it, for the fade. */
    opacity: number;
    /** What stands on the circle, which shrinks into it. */
    content: { opacity: number; scale: number };
    /** The rays go first: small, the edge of the picture would show. */
    rays: number;
    back: number;
}

/** A stop on the way of some values: where they are at that time, and how they got there. */
type Stop = readonly [ms: number, values: readonly number[], curve: (way: number) => number];

// Three leaps, each lower than the one before: lift, squeeze across, stretch upwards, opacity.
const LEAP: readonly Stop[] = [
    [250, [-90, 0.2, 0.2, 0], FADE],
    [650, [46, 0.96, 1.08, 1], UP],
    [920, [0, 1.1, 0.88, 1], DOWN],
    [1040, [0, 1, 1, 1], RECOVER],
    [1300, [34, 0.97, 1.05, 1], UP],
    [1540, [0, 1.07, 0.92, 1], DOWN],
    [1680, [0, 1, 1, 1], RECOVER],
    [2150, [0, 1, 1, 1], FADE],
    [2250, [0, 1.05, 0.94, 1], RECOVER],
    [2480, [24, 0.98, 1.04, 1], UP],
    [2690, [0, 1.05, 0.95, 1], DOWN],
    [2820, [0, 1, 1, 1], RECOVER],
];
// The shade: scale, opacity.
const SHADE: readonly Stop[] = [
    [400, [0.3, 0], FADE],
    [650, [0.6, 0.6], FADE],
    [920, [1.06, 1], DOWN],
    [1040, [1, 1], RECOVER],
    [1300, [0.7, 0.7], UP],
    [1540, [1.04, 1], DOWN],
    [1680, [1, 1], RECOVER],
    [2250, [1, 1], FADE],
    [2480, [0.8, 0.8], UP],
    [2690, [1.02, 1], DOWN],
    [2820, [1, 1], RECOVER],
];

const along = (stops: readonly Stop[], ms: number): readonly number[] => {
    const next = stops.findIndex(([at]) => ms < at);
    const [end, values, curve] = stops[next < 0 ? stops.length - 1 : next] ?? [0, [], FADE];
    const before = stops[next - 1];
    if (!before) return values;
    const way = between(ms, before[0], end, curve);
    return values.map((value, index) => blend(before[1][index] ?? value, value, way));
};

const LETTERS_FROM = 550;
const LETTER_EVERY = 45;
const LETTER_MS = 380;

/**
 * A letter of the title, each a little after the one before.
 * @param ms - Milliseconds since it all began
 * @param index - Its place in the word
 * @returns See {@link LetterFrame}
 */
export const letterFrame = (ms: number, index: number): LetterFrame => {
    const start = LETTERS_FROM + LETTER_EVERY * index;
    const way = between(ms, start, start + LETTER_MS, POP);
    return { opacity: Math.min(1, way), drop: blend(34, 0, way), scale: blend(0.3, 1, way), turn: blend(-14, 0, way) };
};

const RAYS_TURN_PER_MS = 0.011;

/**
 * What stands on the circle at a moment.
 * @param ms - Milliseconds since it all began
 * @returns See {@link SceneFrame}
 */
export const sceneFrame = (ms: number): SceneFrame => {
    const [lift = 0, scaleX = 1, scaleY = 1, opacity = 1] = along(LEAP, ms);
    const [scale = 1, shade = 1] = along(SHADE, ms);
    const detail = between(ms, 650, 1050, ARRIVE);
    return {
        leap: { opacity, lift, scaleX, scaleY },
        shade: { opacity: shade, scale },
        rays: { opacity: between(ms, 300, 700, FADE), turn: ms * RAYS_TURN_PER_MS },
        detail: { opacity: detail, drop: blend(14, 0, detail) },
    };
};

const STANDING: DoneFrame = { circle: 1, opacity: 1, content: { opacity: 1, scale: 1 }, rays: 1, back: 1 };

/**
 * "Done!" as a whole at a moment.
 * @param kind - What it is doing, or null when it stands
 * @param ms - Milliseconds since that began
 * @returns See {@link DoneFrame}
 */
export const doneFrame = (kind: DoneMotion | null, ms: number): DoneFrame => {
    if (kind === null) return STANDING;
    if (kind === 'fade') return { ...STANDING, opacity: 1 - between(ms, 0, DONE_MOTION_MS.fade, FADE) };
    if (kind === 'come') return { ...STANDING, circle: between(ms, 0, COVERED_MS, GROW), back: between(ms, 400, 600, FADE) - between(ms, LEAVE_MS - 150, LEAVE_MS, FADE) };
    const length = DONE_MOTION_MS[kind];
    const gone = between(ms, 0, length * 0.55, SHRINK);
    return {
        ...STANDING,
        circle: 1 - between(ms, 0, length, SHRINK),
        content: { opacity: 1 - gone, scale: blend(1, 0.3, gone) },
        rays: 1 - between(ms, 0, length * 0.2, FADE),
        back: kind === 'back' ? 1 - between(ms, 0, length * 0.3, FADE) : 0,
    };
};
