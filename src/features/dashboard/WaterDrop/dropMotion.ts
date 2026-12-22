// How the drop moves, as tables of moments: the web hands them to the browser, iOS and Android to the
// native side, so that neither runs JavaScript while the drop is only being looked at. Pure numbers.

import { EYES, levelY } from './dropShape';

/** A movement that repeats: at each moment (0 to 1 of the period) the value it has reached. */
export interface Track {
    times: number[];
    values: number[];
}

/** One sparkle's way: it pops up beside the drop, rises, and fades. */
export interface SparkleTracks {
    x: Track;
    y: Track;
    scale: Track;
    opacity: Track;
}

/** The point the drop rocks about, near its bottom, in the drawing's units. */
export const ROCK_PIVOT = { x: 50, y: 112 } as const;
/** The point its face turns about. */
export const FACE_PIVOT = { x: 50, y: 82 } as const;

/** How long it takes to lay its head to both sides once. */
export const SWAY_MS = 3400;
/** After this time the sparkles begin again. */
export const SPARKLE_MS = 5500;
/** After this time the blinks and glances begin again. */
export const BLINK_MS = 11400;
/** How long it watches the water rise after a glass. */
export const WATCH_MS = 1500;
/** How much longer than a run up or down it watches the water. */
export const RUN_WATCH_EXTRA_MS = 500;
/** How long it wobbles after a glass. */
export const WOBBLE_MS = 900;

const SWAY_STEPS = 24;
const BODY_TILT = 5;
// The face goes further than the body, which makes it a head being laid to the side, not a drop that rolls.
const FACE_TILT = 7;
const FACE_SHIFT = 4.5;
const FACE_DIP = 1.4;

const BLINKS_AT_MS = [2300, 4900, 7300, 7580, 10200] as const;
const BLINK_LASTS_MS = 130;
const NO_TIME = 0.0001;

// Now and then it looks at the water, once to each side; its gaze moves off while it blinks.
const GLANCES = [{ fromMs: 2350, toMs: 4200, side: 1 }, { fromMs: 7630, toMs: 9500, side: -1 }] as const;
const GLANCE_MOVES_MS = 140;
// How far the pupils go, so that they stay well inside the eyes, and how far aside of the middle they aim.
const GAZE_REACH = 4.6;
const GAZE_ASIDE = 13;
// The gaze stays on the drop, also while the water's level lies beyond its ends.
const HIGHEST_GAZE_Y = 14;
const LOWEST_GAZE_Y = 116;

const WOBBLE_STEPS = 30;
const SPARKLE_STEPS = 40;
const SPARKLE_LIFE_MS = 2300;
const SPARKLE_RISE = 30;
// Where the sparkles start, one after the other, on alternating sides of the tip.
const SPARKLE_PLACES = [
    { x: 94, y: 48, size: 0.95, drift: 2 },
    { x: 13, y: 50, size: 0.7, drift: -3 },
    { x: 99, y: 58, size: 0.6, drift: 0 },
    { x: 17, y: 38, size: 0.9, drift: -3 },
    { x: 87, y: 34, size: 0.72, drift: 5 },
] as const;

const track = (steps: number, valueAt: (time: number) => number): Track => {
    const times = Array.from({ length: steps + 1 }, (_, index) => index / steps);
    return { times, values: times.map(valueAt) };
};

// From side to side, lingering a little on each: 1 is right, -1 left.
const side = (time: number): number => {
    const swing = Math.sin(2 * Math.PI * time);
    return swing * (1.5 - 0.5 * swing * swing);
};

/** The whole drop rocks, in degrees. */
export const BODY_SWAY = track(SWAY_STEPS, (time) => BODY_TILT * side(time));
/** Its face turns, in degrees. */
export const FACE_TURN = track(SWAY_STEPS, (time) => FACE_TILT * side(time));
/** Its face moves aside. */
export const FACE_X = track(SWAY_STEPS, (time) => FACE_SHIFT * side(time));
/** Its face sinks a little on each side. */
export const FACE_Y = track(SWAY_STEPS, (time) => FACE_DIP * side(time) ** 2);

const blinkTrack = (): Track => {
    const times = [0];
    const values = [0];
    for (const start of BLINKS_AT_MS) {
        const shut = start / BLINK_MS;
        const open = (start + BLINK_LASTS_MS) / BLINK_MS;
        times.push(shut - NO_TIME, shut, open - NO_TIME, open);
        values.push(0, 1, 1, 0);
    }
    return { times: [...times, 1], values: [...values, 0] };
};

/** 1 while its eyes are shut, else 0. */
export const LIDS = blinkTrack();
/** The other way round, for the pupils. */
export const PUPILS: Track = { times: LIDS.times, values: LIDS.values.map((shut) => 1 - shut) };

/**
 * Where the pupils go when it looks at the water.
 * @param fill - How full the drop is, 0 to 1
 * @param side - Which part of the surface it looks at: 1 right, -1 left, 0 the middle
 * @returns How far the pupils move, in the drawing's units
 */
export const gazeAt = (fill: number, side: number): { x: number; y: number } => {
    const across = side * GAZE_ASIDE;
    const down = Math.min(LOWEST_GAZE_Y, Math.max(HIGHEST_GAZE_Y, levelY(fill))) - EYES[0].y;
    const distance = Math.hypot(across, down);
    const reach = distance === 0 ? 0 : Math.min(1, GAZE_REACH / distance);
    return { x: across * reach, y: down * reach };
};

/**
 * Its glances at the water, in step with the blinks.
 * @param fill - How full the drop is, 0 to 1
 * @returns How far the pupils move
 */
export const glanceTracks = (fill: number): { x: Track; y: Track } => {
    const times = [0];
    const spots = [{ x: 0, y: 0 }];
    for (const { fromMs, toMs, side: way } of GLANCES) {
        const spot = gazeAt(fill, way);
        times.push(fromMs / BLINK_MS, (fromMs + GLANCE_MOVES_MS) / BLINK_MS, toMs / BLINK_MS, (toMs + GLANCE_MOVES_MS) / BLINK_MS);
        spots.push({ x: 0, y: 0 }, spot, spot, { x: 0, y: 0 });
    }
    times.push(1);
    spots.push({ x: 0, y: 0 });
    return { x: { times, values: spots.map(({ x }) => x) }, y: { times, values: spots.map(({ y }) => y) } };
};

/** After a glass, how much it looks at the rising water: 1 is fully. */
export const WATCH: Track = { times: [0, 0.1, 0.78, 0.9, 1], values: [0, 1, 1, 0, 0] };

const sparkleTracks = ({ x, y, size, drift }: (typeof SPARKLE_PLACES)[number], index: number): SparkleTracks => {
    // Evenly spread, the last one gone just as the round ends: so none is halfway up when it begins.
    const start = (index / (SPARKLE_PLACES.length - 1)) * (1 - SPARKLE_LIFE_MS / SPARKLE_MS);
    // How much of its life has passed; before 0 and past 1 it cannot be seen.
    const ageAt = (time: number): number => (Math.max(0, time - start) * SPARKLE_MS) / SPARKLE_LIFE_MS;
    const along = (valueAt: (age: number) => number): Track => track(SPARKLE_STEPS, (time) => valueAt(Math.min(1, ageAt(time))));
    return {
        x: along((age) => x + drift * age + 1.6 * Math.sin(2 * Math.PI * age)),
        y: along((age) => y - SPARKLE_RISE * (1 - (1 - age) ** 1.6)),
        // It pops up a little too large and shrinks on its way.
        scale: along((age) => size * Math.min(1, age / 0.16) * (1.15 - 0.4 * age)),
        opacity: along((age) => Math.min(1, age / 0.1) * Math.min(1, (1 - age) / 0.45)),
    };
};

/** The sparkles' ways. */
export const SPARKLES: readonly SparkleTracks[] = SPARKLE_PLACES.map(sparkleTracks);

// A wobble that dies away and is over at time 1.
const wobble = (swings: number, fades: number) => (time: number): number => Math.sin(2 * Math.PI * swings * time) * Math.exp(-fades * time) * (1 - time);

/** The point near its foot it wobbles about. */
export const WOBBLE_PIVOT = { x: 50, y: 118 } as const;
/** After a glass, how much the drop is pressed down (a share of its height); below 0 it stretches. */
export const WOBBLE_PRESS = track(WOBBLE_STEPS, (time) => 0.16 * wobble(2.5, 3)(time));
/** After a glass, how far it rocks, in degrees. */
export const WOBBLE_TILT = track(WOBBLE_STEPS, (time) => 7 * wobble(2, 2.6)(time));
/** How much wider it gets for how much it is pressed. */
export const WOBBLE_WIDENS = 0.75;

/**
 * The value of a movement at a moment, straight between the two moments around it.
 * @param movement - The movement
 * @param time - The moment, 0 to 1
 * @returns The value
 */
export const valueAt = ({ times, values }: Track, time: number): number => {
    const next = times.findIndex((moment) => moment >= time);
    if (next <= 0) return values[Math.max(0, next)] ?? 0;
    const [fromTime = 0, toTime = 1] = [times[next - 1], times[next]];
    const [from = 0, to = 0] = [values[next - 1], values[next]];
    return from + ((to - from) * (time - fromTime)) / (toTime - fromTime);
};
