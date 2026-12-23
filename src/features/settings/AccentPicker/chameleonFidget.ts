// What the chameleon of the accent picker does while it only holds a colour with its tongue: it wags its
// leaf, tugs at its tongue, treads on the spot, and now and then lets go to look round at you. Any of
// it fades out at once when the colour moves. Pure numbers, added to its pose in chameleonWalk.ts.
import { smoothStep } from '@shared/Chameleon';

/** The things it does, in the order it does them. */
export const FIDGETS = ['wag', 'peek', 'tug', 'tread'] as const;
/** One of the things it does. */
export type Fidget = (typeof FIDGETS)[number];

/** What a fidget adds to the way it stands. */
export interface FidgetPose {
    /** How far the leaf swings on, in degrees, and how far the body is lifted (negative). */
    sway: number;
    bob: number;
    /** How hard it leans back against its tongue (0 to 1). */
    tug: number;
    /** How much its gaze leaves the colour, and how far it has turned to look at you (share of a turn). */
    lookAway: number;
    peek: number;
    /** How much it treads on the spot (0 to 1). */
    tread: number;
    isShut: boolean;
}

/** How long each of them takes, in seconds. */
export const FIDGET_SECONDS: Record<Fidget, number> = { wag: 1.9, tug: 2.3, peek: 3.3, tread: 1.7 };

/** It just stands there. */
export const NO_FIDGET: FidgetPose = { sway: 0, bob: 0, tug: 0, lookAway: 0, peek: 0, tread: 0, isShut: false };

/** At this share of a turn it looks straight out of the picture. */
export const PEEK_TURN = 0.42;

// Rises softly from 0 to 1 and falls back again.
const during = (time: number, from: number, to: number, ease: number): number =>
    smoothStep(from, from + ease, time) * (1 - smoothStep(to - ease, to, time));

const POSES: Record<Fidget, (time: number) => Partial<FidgetPose>> = {
    wag: (time) => {
        const share = during(time, 0, 1.9, 0.35);
        return { sway: 17 * Math.sin(2 * Math.PI * 2.3 * time) * share, bob: -1.4 * Math.abs(Math.sin(2 * Math.PI * 2.3 * time)) * share, lookAway: 0.8 * share };
    },
    // Two pulls, the second one harder.
    tug: (time) => ({ tug: 0.65 * during(time, 0, 0.95, 0.4) + during(time, 0.95, 2.3, 0.45), sway: 7 * Math.sin(2 * Math.PI * 4 * time) * during(time, 1.2, 2.1, 0.25) }),
    // The tongue goes in first and comes out again last.
    peek: (time) => ({
        peek: PEEK_TURN * during(time, 0.15, 3.1, 0.6),
        lookAway: during(time, 0, 3.3, 0.3),
        sway: 8 * Math.sin(2 * Math.PI * 1.6 * time) * during(time, 0.9, 2.5, 0.3),
        isShut: (time > 1.25 && time < 1.38) || (time > 1.6 && time < 1.73),
    }),
    tread: (time) => ({ tread: during(time, 0, 1.7, 0.3) }),
};

/**
 * What it does in a moment.
 * @param fidget - Which of the things
 * @param time - For how long already, in seconds
 * @param share - How much of it is left (0 to 1); it fades out when the colour moves
 * @returns What to add to its pose
 */
export const fidgetPose = (fidget: Fidget, time: number, share: number): FidgetPose => {
    if (share <= 0) return NO_FIDGET;
    const { sway, bob, tug, lookAway, peek, tread, isShut } = { ...NO_FIDGET, ...POSES[fidget](time) };
    return { sway: sway * share, bob: bob * share, tug: tug * share, lookAway: lookAway * share, peek: peek * share, tread: tread * share, isShut: isShut && share === 1 };
};
