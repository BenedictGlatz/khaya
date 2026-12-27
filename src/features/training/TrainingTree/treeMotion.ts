// How the tree moves: the change of day, once in the morning, and the tick. Pure functions of the time, so that they can
// be tested and stopped anywhere. All curves are those of the design.
import { Easing } from 'react-native';
import { ROW_HEIGHT } from './treeShapes';

const MOVE = Easing.bezier(0.5, 0.05, 0.2, 1);
const ARRIVE = Easing.bezier(0.22, 0.9, 0.3, 1);
const EASE_IN = Easing.bezier(0.42, 0, 1, 1);
const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);
const LEAVE = Easing.bezier(0.5, 0, 0.4, 1);
const TURN_AWAY = Easing.bezier(0.45, 0, 0.9, 0.6);
const TURN_IN = Easing.bezier(0.1, 0.5, 0.4, 1);
const SLIDE = Easing.bezier(0.45, 0, 0.3, 1);

/**
 * How far a value is between two times, along its curve.
 * @param ms - The time now
 * @param start - When it begins to move
 * @param end - When it has arrived
 * @param curve - How it speeds up and slows down
 * @returns 0 before, 1 after
 */
export const between = (ms: number, start: number, end: number, curve: (way: number) => number): number =>
    curve(Math.min(1, Math.max(0, (ms - start) / (end - start))));

/**
 * A value on its way from one to another.
 * @param from - The value at 0
 * @param to - The value at 1
 * @param way - How far it is
 * @returns The value there
 */
export const blend = (from: number, to: number, way: number): number => from + (to - from) * way;

/** How far the chameleon is out behind the trunk, 0 hidden to 1 looking out; its arm comes last. */
export interface ChameleonReach {
    tail: number;
    head: number;
    arm: number;
}

/** The tree at a moment of the change of day. */
export interface DayChangeFrame {
    /** How many points the rows have moved up. */
    shift: number;
    /** Yesterday's branches on the right: 1 in front, 0 turned away to the trunk's edge. */
    branch: number;
    /** The same training's twig on the left. */
    twig: number;
    /** The twig of the day before, which goes. */
    oldTwig: { scale: number; opacity: number };
    /** The marks in the bark, 0 to 1 of their way round. */
    bark: number;
    /** Names between small and thin (0) and big and bold (1): the one that becomes today's. Yesterday's goes the other way. */
    name: number;
    /** The rows that go under the foliage. */
    gone: number;
    /** The hole of the next training turning into the accent. */
    ring: number;
    chameleon: ChameleonReach;
    /** The play button. */
    button: number;
}

/** How long the change of day takes, and the pause before it in which the eye finds the page. */
export const DAY_CHANGE_MS = 2160;
export const DAY_CHANGE_DELAY_MS = 350;

/** How far the marks in the bark slide on the way round. */
export const BARK_SLIDE = 42;

/**
 * The tree at a moment of the change of day.
 * @param ms - Milliseconds since it began; {@link DAY_CHANGE_MS} and more are the new day
 * @param units - How many trainings yesterday had, each a row to move up
 * @returns See {@link DayChangeFrame}
 */
export const dayChangeFrame = (ms: number, units: number): DayChangeFrame => {
    const oldTwig = between(ms, 0, 495, EASE_IN);
    return {
        shift: units * ROW_HEIGHT * between(ms, 45, 1215, MOVE),
        branch: 1 - between(ms, 0, 540, TURN_AWAY),
        twig: between(ms, 495, 1170, TURN_IN),
        oldTwig: { scale: blend(1, 0.3, oldTwig), opacity: 1 - oldTwig },
        bark: between(ms, 0, 1170, SLIDE),
        name: between(ms, 90, 1170, MOVE),
        gone: 1 - between(ms, 45, 630, EASE_IN),
        ring: between(ms, 675, 1215, EASE_IN_OUT),
        chameleon: {
            tail: between(ms, 900, 1710, ARRIVE),
            head: between(ms, 945, 1845, ARRIVE),
            arm: between(ms, 1260, DAY_CHANGE_MS, softly),
        },
        button: between(ms, 1035, 1755, ARRIVE),
    };
};

/** A label that rolls to its new text: where the old and the new one are, and how visible. */
export interface RollingLabel {
    before: { y: number; opacity: number };
    after: { y: number; opacity: number };
}

const ROLL_DISTANCE = 20;
const ROLL_STAGGER_MS = 67.5;

/**
 * The label of a row while it rolls over to the new day.
 * @param ms - Milliseconds since the change of day began
 * @param place - The row's place from yesterday's down, each a little later than the one above
 * @returns See {@link RollingLabel}
 */
export const rollingLabel = (ms: number, place: number): RollingLabel => {
    const time = ms - place * ROLL_STAGGER_MS;
    const before = between(time, 315, 855, LEAVE);
    const after = between(time, 450, 1035, ARRIVE);
    return {
        before: { y: blend(0, -ROLL_DISTANCE, before), opacity: 1 - before },
        after: { y: blend(ROLL_DISTANCE, 0, after), opacity: after },
    };
};

// The arm: fast out of the head, and slower and slower as it comes to rest on the trunk.
function softly(way: number): number {
    const start = Math.min(1, way * 3);
    return 0.35 * way * way * (3 - 2 * way) + 0.65 * (1 - (1 - way) ** 2.6) * start;
}

/** The tree at a moment after a training was ticked. */
export interface TickFrame {
    /** The new branch, 0 to 1 of its length, and its leaves, which unfold after it. */
    branch: number;
    leaves: number;
    /** The hole it grows out of. */
    hole: number;
    isHappy: boolean;
    /** The chameleon where it is; and beside the next training of the day, once it left. */
    here: ChameleonReach;
    next: ChameleonReach;
    hearts: readonly { x: number; y: number; scale: number; opacity: number }[];
}

/** How long a tick takes until the chameleon is gone, and until it looks out beside the next training of the day. */
export const TICK_MS = 1500;
export const TICK_TO_NEXT_MS = 2200;

// Where the hearts rise beside its head, one after the other.
const HEARTS = [{ x: 88, y: -32, scale: 1.7, start: 180 }, { x: 101, y: -46, scale: 1.15, start: 330 }, { x: 76, y: -48, scale: 1, start: 480 }] as const;
const HEART_MS = 760;
const HEART_RISE = 16;

/**
 * The tree at a moment after a training was ticked: the branch grows, the chameleon is happy and slips away.
 * @param ms - Milliseconds since the tick
 * @returns See {@link TickFrame}
 */
export const tickFrame = (ms: number): TickFrame => {
    const leaving = between(ms, 950, TICK_MS - 60, EASE_IN_OUT);
    const armLeaving = between(ms, 900, 1200, EASE_IN);
    return {
        branch: between(ms, 60, 480, ARRIVE),
        leaves: between(ms, 260, 700, ARRIVE),
        hole: 1 - between(ms, 0, 160, EASE_IN),
        isHappy: ms < TICK_MS,
        here: { tail: 1 - leaving, head: 1 - leaving, arm: 1 - armLeaving },
        next: {
            tail: between(ms, 1450, 1950, ARRIVE),
            head: between(ms, 1480, 2020, ARRIVE),
            arm: between(ms, 1680, TICK_TO_NEXT_MS, softly),
        },
        hearts: HEARTS.map(({ x, y, scale, start }) => {
            const way = Math.min(1, Math.max(0, (ms - start) / HEART_MS));
            return { x, y: y - HEART_RISE * (1 - (1 - way) ** 2), scale: scale * Math.min(1, way / 0.18), opacity: way === 0 ? 0 : Math.min(1, (1 - way) / 0.3) };
        }),
    };
};
