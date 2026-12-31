// The movements of the seed choice as functions of time. One clock runs through each scene in milliseconds, and
// everything that moves reads its place from it.
import type { Animated} from 'react-native';
import { Easing } from 'react-native';
import { mix, part, smooth } from '../engine/maths';

/** From when to when, in milliseconds. */
export type Span = readonly [from: number, to: number];

const FRAMES_PER_SECOND = 60;

/**
 * Lets a value follow a function of the clock.
 * @param clock - The clock, in milliseconds
 * @param span - When the function changes; before and after it stays at its ends
 * @param at - The value at a time
 * @returns The value, for a style
 */
export const follow = (clock: Animated.Value, [from, to]: Span, at: (time: number) => number): Animated.AnimatedInterpolation<number> => {
    const steps = Math.max(1, Math.ceil(((to - from) / 1000) * FRAMES_PER_SECOND));
    const times = Array.from({ length: steps + 1 }, (_, step) => from + ((to - from) * step) / steps);
    return clock.interpolate({ inputRange: times, outputRange: times.map(at), extrapolate: 'clamp' });
};

/** A frame of a movement: when it is reached (0 to 1), its value, and how the way to the next one is eased. */
type KeyFrame = readonly [share: number, value: number, ease?: (share: number) => number];

/**
 * The value between frames.
 * @param frames - The frames in order, the first at 0 and the last at 1
 * @param share - Where, 0 to 1
 * @returns The value there
 */
export const between = (frames: readonly KeyFrame[], share: number): number => {
    let index = 0;
    while (index < frames.length - 2 && share > (frames[index + 1]?.[0] ?? 1)) index += 1;
    const [from, start, ease = (value: number) => value] = frames[index] ?? [0, 0];
    const [to, end] = frames[index + 1] ?? [1, start];
    return mix(start, end, ease(part(share, from, to)));
};

const EASE_IN = Easing.bezier(0.42, 0, 1, 1);
const EASE_OUT = Easing.bezier(0, 0, 0.58, 1);
const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/**
 * A fade that starts and stops gently.
 * @param clock - The clock
 * @param from - When it begins
 * @param length - How long it takes
 * @param start - How much is seen before it
 * @param end - How much is seen after it
 * @returns The opacity
 */
export const fade = (clock: Animated.Value, from: number, length: number, start: number, end: number): Animated.AnimatedInterpolation<number> =>
    follow(clock, [from, from + length], (time) => mix(start, end, EASE(part(time, from, from + length))));

/** The sack shakes this long before it opens. */
export const SHAKE_MS = 520;
/** When the seeds lie still and can be tapped. */
export const READY_MS = SHAKE_MS + 1970;
// Once the last seed is out of its neck, the empty sack fades away.
const SACK_LEAVES_MS = 1620;
const SACK_FADE_MS = 550;
/** From here on the sack is no longer there, not for a tap or a screen reader either. */
export const SACK_GONE_MS = 2220;
/** When nothing moves any more. */
export const OPEN_MS = READY_MS;
// It shrinks a little as it goes, and sinks by a share of its height.
const SACK_GONE_SIZE = 0.86;
const SACK_SINKS = 0.03;
const JOLT_MS = 600;

const shake = (time: number, frames: readonly KeyFrame[]): number => between(frames, EASE_IN_OUT(part(time, 0, SHAKE_MS)));
const jolt = (time: number, frames: readonly KeyFrame[]): number => between(frames, EASE_OUT(part(time, SHAKE_MS, SHAKE_MS + JOLT_MS)));

/**
 * How the sack turns, in degrees, while it is shaken and opens.
 * @param time - The clock
 * @returns Degrees
 */
export const sackTurn = (time: number): number => shake(time, [[0, 0], [1 / 3, -3], [2 / 3, 3], [1, 0]]);
/**
 * How wide the sack is meanwhile.
 * @param time - The clock
 * @returns A share of its width
 */
export const sackWide = (time: number): number =>
    (time < SHAKE_MS ? shake(time, [[0, 1], [2 / 3, 1], [1, 1.08]]) : jolt(time, [[0, 1.08], [1 / 3, 0.95], [2 / 3, 1.02], [1, 1]]));
/**
 * How high the sack is meanwhile.
 * @param time - The clock
 * @returns A share of its height
 */
export const sackHigh = (time: number): number =>
    (time < SHAKE_MS ? shake(time, [[0, 1], [2 / 3, 1], [1, 0.88]]) : jolt(time, [[0, 0.88], [1 / 3, 1.08], [2 / 3, 0.98], [1, 1]]));
/**
 * A place or a size of the sack on its way from closed to open.
 * @param time - The clock
 * @param closed - The value while it is closed
 * @param open - The value while the seeds come out
 * @returns The value now
 */
export const sackPlace = (time: number, closed: number, open: number): number =>
    mix(closed, open, Easing.bezier(0.3, 0.8, 0.3, 1)(part(time, SHAKE_MS, SHAKE_MS + 700)));

/** When the empty sack goes. */
export const SACK_GOES: Span = [SACK_LEAVES_MS, SACK_LEAVES_MS + SACK_FADE_MS];
const sackAway = (time: number): number => EASE_IN_OUT(part(time, ...SACK_GOES));
/**
 * How much of the empty sack is still seen.
 * @param time - The clock
 * @returns 1 all of it, 0 gone
 */
export const sackSeen = (time: number): number => 1 - sackAway(time);
/**
 * How large the sack still is as it goes.
 * @param time - The clock
 * @returns A share of its size
 */
export const sackShrinks = (time: number): number => mix(1, SACK_GONE_SIZE, sackAway(time));
/**
 * How far the sack sinks as it goes.
 * @param time - The clock
 * @returns A share of its height
 */
export const sackSinks = (time: number): number => SACK_SINKS * sackAway(time);

const NECK_SETTLED_MS = 2000;
/**
 * How wide the neck of the sack is open: it springs open once, a little beyond 1.
 * @param time - The clock
 * @returns 0 tied, 1 open
 */
export const neckOpen = (time: number): number => {
    const seconds = (time - 500) / 1000;
    if (seconds <= 0) return 0;
    if (time > NECK_SETTLED_MS) return 1;
    return 1 - Math.exp(-10 * seconds) * (Math.cos(9 * seconds) + (10 / 9) * Math.sin(9 * seconds));
};
/**
 * How far the loop has slipped open; it does so before the neck widens.
 * @param time - The clock
 * @returns 0 tied, 1 open
 */
export const loopOpen = (time: number): number => part(time, 180, 560) ** 2;

const SEED_LEAVES_MS = [380, 580, 780];
/**
 * The light of a seed on the sack's belly goes out as the seed leaves.
 * @param time - The clock
 * @param index - Which seed, in the order they come out
 * @returns How bright it still is, 1 to 0
 */
export const bellyLight = (time: number, index: number): number => {
    const leaves = SHAKE_MS + (SEED_LEAVES_MS[index] ?? 0);
    return 1 - part(time, leaves, leaves + 160);
};

const JUMP_MS = 820;
const HOP_MS = 340;
const SEED_TURNS = [300, -300, 200];
const jumpEase = Easing.bezier(0.35, 0.1, 0.7, 0.9);

/** One of the three seeds on its way out of the sack: its span, and where it is seen from its place. */
export interface SeedJump {
    span: Span;
    x: (time: number) => number;
    y: (time: number) => number;
    size: (time: number) => number;
    /** Degrees. */
    turn: (time: number) => number;
    opacity: (time: number) => number;
    /** From here on it is out of the neck and in front of the sack; before, it rises behind the front wall. */
    isOutAt: (time: number) => boolean;
}

// The share of the way a seed takes to rise out of the neck.
const RISES = 0.36;

/**
 * The jump of a seed out of the sack: straight up through the neck, then down in front of it to its place, rolling, and
 * a small hop when it has landed.
 * @param index - Which seed, 0 to 2
 * @param fromX - The sack's opening, seen from the seed's place
 * @param fromY - The same, up and down
 * @param rise - How far it rises above the opening
 * @returns The jump
 */
export const seedJump = (index: number, fromX: number, fromY: number, rise: number): SeedJump => {
    const leaves = SHAKE_MS + (SEED_LEAVES_MS[index] ?? 0);
    const lands = leaves + JUMP_MS;
    const way = (time: number): number => jumpEase(part(time, leaves, lands));
    const risen = (time: number): number => 1 - (1 - part(way(time), 0, RISES)) ** 2;
    const fallen = (time: number): number => part(way(time), RISES, 1);
    const aside = (time: number): number => 1 - smooth(fallen(time));
    const hop = (time: number): number => between([[0, 0], [0.5, -14, EASE_IN], [1, 0]], EASE_OUT(part(time, lands, lands + HOP_MS)));
    return {
        span: [leaves, lands + HOP_MS],
        x: (time) => fromX * aside(time),
        y: (time) => (fromY - rise * risen(time)) * (1 - fallen(time) ** 1.8) + hop(time),
        size: (time) => 0.25 + 0.12 * part(way(time), 0, RISES) + 0.63 * Math.min(1, fallen(time) * 1.6),
        turn: (time) => (SEED_TURNS[index] ?? 0) * (1 - way(time)),
        opacity: (time) => Math.min(1, way(time) * 24),
        isOutAt: (time) => way(time) > RISES,
    };
};

/** The light breathes: one breath in milliseconds. */
export const BREATH_MS = 4200;

/**
 * How bright a light is while it breathes.
 * @param share - Where in the breath, 0 to 1; more goes on into the next
 * @returns 1 at its brightest, 0.6 at its weakest
 */
export const breath = (share: number): number => between([[0, 1, EASE_IN_OUT], [0.5, 0.6, EASE_IN_OUT], [1, 1]], share % 1);

/** How long a seed takes to its place in its world. */
export const ARRIVE_MS = 650;
/**
 * How far it is; it goes a little beyond its place and comes back.
 * @param time - The clock
 * @returns 0 where it was tapped, 1 at its place
 */
export const arriveWay = (time: number): number => Easing.bezier(0.3, 1.15, 0.4, 1)(part(time, 0, ARRIVE_MS));

/** How long the seed falls into the ground. */
export const FALL_MS = 1650;
/**
 * How the sky of the seed's world comes, and its ground from below.
 * @param time - The clock
 * @returns 0 to 1
 */
export const skyComes = (time: number): number => EASE(part(time, 0, 700));
/**
 * How far the ground still is below its place: 1 to 0.
 * @param time - The clock
 * @returns 1 out of sight, 0 in its place
 */
export const groundAway = (time: number): number => 1 - Easing.bezier(0.2, 0.8, 0.3, 1)(part(time, 0, 850));

/** A place and size on the way of the falling seed. */
export interface FallStart {
    x: number;
    y: number;
    size: number;
}

/**
 * The seed's fall into the ground: it rises, holds still for a moment, falls and settles.
 * @param start - Where it comes from, seen from the place it will lie
 * @param highY - The highest point, seen from there
 * @returns Its place and its size, by the clock
 */
export const seedFall = (start: FallStart, highY: number): Record<'x' | 'y' | 'wide' | 'high', (time: number) => number> => {
    const rises = Easing.bezier(0.3, 0.7, 0.3, 1);
    const falls = Easing.bezier(0.6, 0, 0.9, 0.6);
    const way = (first: number, top: number, held: number, landed: number, end: number) => (time: number): number =>
        between([[0, first, rises], [0.5, top, EASE_IN_OUT], [0.62, held, falls], [0.88, landed, EASE_OUT], [1, end]], time / FALL_MS);
    return {
        x: (time) => between([[0, start.x, rises], [0.5, 0], [1, 0]], time / FALL_MS),
        y: way(start.y, highY, highY - 8, 5, 0),
        wide: way(start.size, 0.92, 0.92, 1.03, 1),
        high: way(start.size, 0.92, 0.92, 0.96, 1),
    };
};
