// Who knows what about a lick that is going on: the chameleon on Start begins it, the layer over the
// whole app paints it (LickHost), and the pieces of the page follow its frames (SuctionPiece).
import { useSyncExternalStore } from 'react';
import type { LickKind } from './lickOdds';
import type { LickEffect } from './suction';
import type { ScreenPoint } from './stage';

/** A lick that is going on; places are in the window. */
export interface Lick {
    kind: LickKind;
    /** Where the chameleon's feet are, and how many points one unit of its drawing is. */
    feet: ScreenPoint;
    unit: number;
}

/** What the page does at one moment. */
export interface PageFrame {
    effect: LickEffect;
    /** Seconds since the start. */
    time: number;
    /** Where the tongue hits, in the window. */
    hole: ScreenPoint;
    /** 1 as the show goes; on the way to 0 everything returns to its place, when it is cut short. */
    strength: number;
}

type FrameListener = (frame: PageFrame | null) => void;

let current: Lick | null = null;
const lickListeners = new Set<() => void>();
const frameListeners = new Set<FrameListener>();

const setLick = (lick: Lick | null): void => {
    current = lick;
    lickListeners.forEach((listener) => listener());
};

/**
 * Starts a lick, unless one is going on.
 * @param lick - Which one, and where the chameleon is
 */
export const startLick = (lick: Lick): void => {
    if (!current) setLick(lick);
};

/** Ends the lick at once, with everything in its place; also when the page is left in the middle of it. */
export const endLick = (): void => {
    if (!current) return;
    frameListeners.forEach((listener) => listener(null));
    setLick(null);
};

/**
 * Tells the pieces of the page what they do now.
 * @param frame - The moment
 * @returns Nothing
 */
export const showPageFrame = (frame: PageFrame): void => frameListeners.forEach((listener) => listener(frame));

/**
 * Follows the frames of a lick that moves the page.
 * @param listener - Called with every frame, and with null once everything is back in its place
 * @returns Stops it
 */
export const onPageFrame = (listener: FrameListener): (() => void) => {
    frameListeners.add(listener);
    return () => { frameListeners.delete(listener); };
};

const subscribe = (listener: () => void): (() => void) => {
    lickListeners.add(listener);
    return () => { lickListeners.delete(listener); };
};

/**
 * The lick that is going on.
 * @returns It, or null
 */
export const useLick = (): Lick | null => useSyncExternalStore(subscribe, () => current, () => current);
