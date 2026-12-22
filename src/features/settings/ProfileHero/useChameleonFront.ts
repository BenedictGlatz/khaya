import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useReducedMotion } from '@shared/useReducedMotion';
import { FRONT_AT_REST, endPoke, frontPose, quietFor, startPoke, stepFront } from './chameleonFront';
import type { FrontPose, FrontState } from './chameleonFront';

// A frame that comes late counts as no longer than this.
const LONGEST_FRAME_MS = 50;

/** The chameleon of the profile at one moment, and what a finger on it does. */
export interface ChameleonFrontLife {
    pose: FrontPose;
    /** The finger comes down; the share is where, from 0 (its left edge) to 1 (its right edge). */
    onPoke: (share: number) => void;
    onLetGo: () => void;
}

/**
 * Lets the chameleon of the profile lay its head to the side, blink, and give way to a finger. It is
 * drawn frame by frame only while something moves; in between a timer waits for its next blink or
 * tilt. All of it stops when the page is left. With less motion asked for it only shuts its eyes for
 * as long as the finger stays.
 * @returns How it is now, and the handlers for the touch
 */
export const useChameleonFront = (): ChameleonFrontLife => {
    const reducedMotion = useReducedMotion();
    const [state, setState] = useState<FrontState>(FRONT_AT_REST);
    const stateRef = useRef<FrontState>(FRONT_AT_REST);
    const frameRef = useRef<number | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const show = useCallback((next: FrontState): void => {
        stateRef.current = next;
        setState(next);
    }, []);

    const stop = useCallback((): void => {
        if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        if (timerRef.current !== null) clearTimeout(timerRef.current);
        frameRef.current = null;
        timerRef.current = null;
    }, []);

    // Runs until nothing moves, then waits for the next thing to happen and runs on.
    const run = useCallback((): void => {
        stop();
        let lastTime: number | null = null;
        const tick = (time: number): void => {
            const elapsed = lastTime === null ? 0 : Math.min(time - lastTime, LONGEST_FRAME_MS);
            lastTime = time;
            show(stepFront(stateRef.current, elapsed));
            const quiet = quietFor(stateRef.current);
            if (quiet <= LONGEST_FRAME_MS) {
                frameRef.current = requestAnimationFrame(tick);
                return;
            }
            frameRef.current = null;
            if (quiet === Infinity) return;
            timerRef.current = setTimeout(() => {
                stateRef.current = stepFront(stateRef.current, quiet);
                run();
            }, quiet);
        };
        frameRef.current = requestAnimationFrame(tick);
    }, [show, stop]);

    useFocusEffect(useCallback(() => {
        if (!reducedMotion) run();
        return () => {
            stop();
            show(FRONT_AT_REST);
        };
    }, [reducedMotion, run, show, stop]));

    const onPoke = (share: number): void => {
        if (reducedMotion) {
            show({ ...FRONT_AT_REST, isHeld: true });
            return;
        }
        stateRef.current = startPoke(stateRef.current, share);
        run();
    };
    const onLetGo = (): void => {
        if (reducedMotion) {
            show(FRONT_AT_REST);
            return;
        }
        stateRef.current = endPoke(stateRef.current);
        run();
    };

    return { pose: frontPose(state), onPoke, onLetGo };
};
