// The lick itself, for every shape of the tip and for the broken glass: the chameleon turns to the
// viewer, ducks, shoots its tongue at the screen, sticks, and lets go when it is tapped or swiped or
// after a while. Pure arithmetic from the time, so any moment can be painted and tested.
import { FACING, RESTING_POSE, figureShapes, heartShapes, mouthPlace } from './figure';
import type { FigureState } from './figure';
import { clamp01, smooth } from './stage';
import type { LickStage, ScreenPoint, StageShape } from './stage';
import { printShapes, splashShapes, tongueShapes } from './tongue';
import type { TongueState } from './tongue';
import { TIP_TILT } from './tongueTips';
import type { TongueTip } from './tongueTips';

/** What made the tongue let go, and when (in seconds since the start). */
export interface LickRelease {
    by: 'time' | 'tap' | 'swipe';
    at: number;
    /** How far the finger had pulled it by then. */
    drag: ScreenPoint;
}

/** What the lick depends on besides the time. */
export interface LickInput {
    /** Null while it sticks. */
    release: LickRelease | null;
    /** How far a finger pulls it right now. */
    drag: ScreenPoint;
}

/** The colours the user's theme gives. */
export interface LickColors {
    skin: string;
    heart: string;
}

/** The tongue leaves the mouth and hits the glass at these seconds. */
export const LAUNCH_AT = 1.12;
export const HIT_AT = 1.3;
/** It lets go by itself after sticking this long. */
export const STICK_SECONDS = 3;
/** Pulled this far, it comes off. */
export const PULL_OFF = 110;

const PULL_FULL = 128;
// The tip lags behind the finger.
const PULL_FOLLOWS = 0.72;
const PEEL_SECONDS = { time: 0.42, tap: 0.12, swipe: 0 } as const;
const BACK_SECONDS = 0.2;
const AFTER_SECONDS = 1.9;
const SLIDE = 34;

/**
 * The seconds at which the tongue is off the glass, and back in the mouth.
 * @param release - What made it let go, or null while it sticks
 * @returns The two times, Infinity while it sticks
 */
export const releaseTimes = (release: LickRelease | null): { off: number; back: number } => {
    if (!release) return { off: Infinity, back: Infinity };
    const off = Math.max(release.at, HIT_AT + 0.1) + PEEL_SECONDS[release.by];
    return { off, back: off + BACK_SECONDS };
};

/**
 * Whether everything is as it was before.
 * @param time - Seconds since the start
 * @param release - What made it let go, or null
 * @returns True once it may be taken away
 */
export const isLickOver = (time: number, release: LickRelease | null): boolean => time > releaseTimes(release).back + AFTER_SECONDS;

// Stuck, it slides down in little jerks and turns with them.
const slideAt = (stuck: number): number => SLIDE * (smooth(0.35, 0.8, stuck) * 0.35 + smooth(1.1, 1.5, stuck) * 0.3 + smooth(1.9, 2.5, stuck) * 0.35);
const swayAt = (stuck: number): number => 3 * (smooth(0.35, 0.8, stuck) - smooth(1.1, 1.5, stuck) + smooth(1.9, 2.5, stuck) * 0.8);

/**
 * How the chameleon moves through the lick; `worry` (0 to 1) makes it sweat while the tongue sticks.
 * @param time - Seconds since the start
 * @param release - What made the tongue let go, or null
 * @param skin - Its skin as #RRGGBB
 * @param worry - How much it sweats while the tongue sticks (0 to 1)
 * @returns How it looks
 */
export const lickFigure = (time: number, release: LickRelease | null, skin: string, worry = 0): FigureState => {
    const { off, back } = releaseTimes(release);
    const stuck = time - HIT_AT;
    const after = time - back;
    let press = 0.17 * smooth(0.78, 1.05, time) * (1 - smooth(LAUNCH_AT - 0.02, LAUNCH_AT + 0.1, time));
    if (stuck > 0 && time < off) press += -0.05 * smooth(0, 0.1, stuck) + 0.05 * Math.exp(-6 * stuck) * Math.sin(stuck * 40);
    if (after > 0 && after < 1.2) press += 0.2 * Math.exp(-5 * after) * Math.cos(after * 17);
    let sway = 10 * Math.sin(time * 9) * smooth(0.35, 0.6, time) * (1 - smooth(0.9, 1.1, time));
    if (stuck > 0) sway += 14 * Math.exp(-3 * stuck) * Math.sin(stuck * 22);
    if (after > 0) sway += 16 * Math.exp(-2 * after) * Math.sin(after * 20);
    const isTurning = smooth(0, 0.12, time) * (1 - smooth(0.3, 0.42, time));
    const turnsBack = after > 0 ? smooth(1.1, 1.2, after) * (1 - smooth(1.45, 1.6, after)) : 0;
    const eyesShut = (time > 0.18 && time < 0.3) || (after > 0.05 && after < 1.05) || (after > 1.25 && after < 1.4);
    return {
        pose: {
            ...RESTING_POSE,
            turn: FACING * smooth(0, 0.4, time) * (after > 0 ? 1 - smooth(1.15, 1.55, after) : 1),
            stepAmount: 0.5 * isTurning + 0.5 * turnsBack,
            sway,
            look: stuck > 0 && time < off ? 0.55 : 0,
            eyesOpen: eyesShut ? 0 : 1,
            strain: 0.8 * worry * smooth(0.1, 0.35, stuck) * (after > 0 ? 1 - smooth(0.2, 0.7, after) : 1),
            sweatPhase: time * 0.9,
        },
        press,
        mouthOpen: smooth(0.92, 1.06, time) * (after > 0 ? 1 - smooth(0, 0.08, after) : 1),
        skin,
    };
};

/**
 * The tongue at a moment, null while it is in the mouth.
 * @param time - Seconds since the start
 * @param tipShape - The shape of the tip
 * @param input - What the finger does
 * @param mouth - Where the mouth is
 * @param target - Where it hits the glass
 * @returns The tongue, or null
 */
export const tongueAt = (time: number, tipShape: TongueTip, input: LickInput, mouth: ScreenPoint, target: ScreenPoint): TongueState | null => {
    const { release } = input;
    const { off, back } = releaseTimes(release);
    if (time < LAUNCH_AT || time >= back) return null;
    const stuck = time - HIT_AT;
    const letGo = release?.at ?? Infinity;
    const held = Math.min(stuck, letGo - HIT_AT);
    const drag = release?.drag ?? input.drag;
    const pulled = Math.hypot(drag.x, drag.y);
    const state: TongueState = {
        tipShape, mouth,
        tip: { x: target.x + drag.x * PULL_FOLLOWS, y: target.y + slideAt(held) + drag.y * PULL_FOLLOWS },
        reach: Math.min(1, ((time - LAUNCH_AT) / (HIT_AT - LAUNCH_AT)) ** 0.8),
        spread: smooth(0, 0.06, stuck),
        tilt: TIP_TILT[tipShape] + swayAt(held) + 0.14 * drag.x,
        wobble: 0, pull: Math.min(1, pulled / PULL_FULL), pullAngle: Math.atan2(drag.y, drag.x), peel: 0, swing: 0,
    };
    if (stuck > 0) {
        state.wobble = 0.2 * Math.exp(-5.5 * stuck) * Math.cos(stuck * 30);
        state.tilt += 14 * Math.exp(-3.2 * stuck) * Math.cos(stuck * 15);
        state.swing = 13 * Math.exp(-4 * stuck) * Math.sin(stuck * 26);
    }
    if (time > letGo && time < off) {
        state.peel = clamp01((time - letGo) / (off - letGo));
        if (release?.by === 'time') {
            state.pull = 0.35 * state.peel;
            state.pullAngle = -Math.PI / 2;
            state.tip.y -= 10 * state.peel;
            state.tilt += 6 * state.peel;
        } else {
            state.wobble += 0.12 * state.peel;
        }
    }
    if (time >= off) {
        const way = (time - off) / BACK_SECONDS;
        state.reach = Math.max(0.02, 1 - way ** 0.75);
        state.spread = 1 - smooth(0, 0.25, way);
        state.pull = 0.5 * (1 - way);
        state.swing = release?.by === 'swipe' ? -48 * Math.sin(way * 6) : 16 * Math.sin(way * 8);
        state.wobble = 0;
        state.tilt += (time - off) * 900;
    }
    return state;
};

// What it left on the glass, worked out from the moment it let go.
const printAt = (time: number, tipShape: TongueTip, input: LickInput, mouth: ScreenPoint, target: ScreenPoint): StageShape[] => {
    if (!input.release) return [];
    const { off, back } = releaseTimes(input.release);
    const letGo = input.release.at;
    const last = tongueAt(Math.max(HIT_AT, letGo), tipShape, input, mouth, target);
    if (!last) return [];
    // Peeling off by itself, the tip covers its print until it is gone.
    const settled = HIT_AT + 1.5 < letGo ? last : { ...last, tilt: TIP_TILT[tipShape] + swayAt(letGo - HIT_AT) + 0.14 * input.release.drag.x };
    return printShapes(settled, time - (input.release.by === 'time' ? back : off));
};

/**
 * A lick at one moment.
 * @param time - Seconds since the start
 * @param tipShape - The shape of the tip
 * @param input - What the finger does, and whether the tongue has let go
 * @param stage - Where everything is
 * @param colors - The user's colours
 * @param worry - How guilty it looks (0 to 1), for the broken glass
 * @returns The shapes to paint, back to front
 */
export const lickShapes = (time: number, tipShape: TongueTip, input: LickInput, stage: LickStage, colors: LickColors, worry = 0): StageShape[] => {
    const figure = lickFigure(time, input.release, colors.skin, worry);
    const mouth = mouthPlace(figure, stage);
    const tongue = tongueAt(time, tipShape, input, mouth, stage.target);
    const { back } = releaseTimes(input.release);
    return [
        ...figureShapes(figure, stage),
        ...heartShapes(mouth, time - back - 0.15, colors.heart),
        ...printAt(time, tipShape, input, mouth, stage.target),
        ...(tongue ? tongueShapes(tongue) : []),
        ...splashShapes(stage.target, time - HIT_AT),
    ];
};
