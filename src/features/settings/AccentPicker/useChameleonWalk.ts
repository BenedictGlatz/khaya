import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@shared/useReducedMotion';
import { isSettled, restingState, stepWalk } from './chameleonWalk';
import type { WalkState } from './chameleonWalk';

// A frame that comes late (the page was hidden) counts as no longer than this, so the chameleon
// does not jump.
const LONGEST_FRAME_MS = 50;

/**
 * The chameleon following a colour along the band, moment by moment (see `chameleonWalk.ts`).
 * With less motion asked for, it stands at the colour at once.
 * @param targetX - The colour's place along the band
 * @returns Where the chameleon is now
 */
export const useChameleonWalk = (targetX: number): WalkState => {
    const reducedMotion = useReducedMotion();
    const [walk, setWalk] = useState<WalkState>(() => restingState(targetX));
    const targetRef = useRef(targetX);
    targetRef.current = targetX;
    const moving = !reducedMotion && !isSettled(walk, targetX);

    // While it has somewhere to go, step it once a frame; the loop ends when it has settled.
    useEffect(() => {
        if (!moving) return undefined;
        let frame = 0;
        let lastTime: number | null = null;
        const tick = (time: number): void => {
            const elapsed = lastTime === null ? 0 : Math.min(time - lastTime, LONGEST_FRAME_MS);
            lastTime = time;
            setWalk((state) => stepWalk(state, targetRef.current, elapsed));
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [moving]);

    return reducedMotion ? restingState(targetX) : walk;
};
