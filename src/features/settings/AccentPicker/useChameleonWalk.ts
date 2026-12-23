import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { playSound } from '@core/sound';
import { useReducedMotion } from '@shared/useReducedMotion';
import { mixColors } from '@theme/colorMix';
import { restingState, stepWalk } from './chameleonWalk';
import type { WalkState } from './chameleonWalk';

// A frame that comes late (the page was hidden) counts as no longer than this, so the chameleon
// does not jump.
const LONGEST_FRAME_MS = 50;
// The skin takes the new colour only while the tongue holds it, blending in at this rate per second.
const CAUGHT_FROM = 0.98;
const SKIN_BLEND_RATE = 10;

/** The chameleon of the picker at one moment: where it is, and the colour of its skin. */
export interface ChameleonWalk {
    state: WalkState;
    skin: string;
}

/**
 * The skin after a moment: it blends towards the picked colour only while the tongue has caught it,
 * and is set to it exactly once the blend no longer changes it.
 * @param skin - The skin before
 * @param picked - The picked colour
 * @param tongue - How far the tongue is out (0 to 1)
 * @param seconds - The length of the moment
 * @returns The skin after
 */
export const nextSkin = (skin: string, picked: string, tongue: number, seconds: number): string => {
    if (tongue < CAUGHT_FROM || skin === picked || seconds <= 0) return skin;
    const blended = mixColors(skin, picked, 1 - Math.exp(-SKIN_BLEND_RATE * seconds));
    return blended === skin ? picked : blended;
};

/**
 * The chameleon following a colour along the band, moment by moment (see `chameleonWalk.ts`). It keeps
 * moving while its page is shown (breathing, blinking, the leaf swinging), and stops when the page is
 * left. With less motion asked for, it stands at the colour at once, already in it.
 * @param targetX - The colour's place along the band
 * @param picked - The picked colour, which the skin takes once the tongue catches it
 * @returns Where the chameleon is now, and its skin
 */
export const useChameleonWalk = (targetX: number, picked: string): ChameleonWalk => {
    const reducedMotion = useReducedMotion();
    const [walk, setWalk] = useState<ChameleonWalk>(() => ({ state: restingState(targetX), skin: picked }));
    const targetRef = useRef(targetX);
    targetRef.current = targetX;
    const pickedRef = useRef(picked);
    pickedRef.current = picked;

    // Step it once a frame while the page is shown; leaving the page ends the loop.
    useFocusEffect(useCallback(() => {
        if (reducedMotion) return undefined;
        let frame = 0;
        let lastTime: number | null = null;
        const tick = (time: number): void => {
            const elapsed = lastTime === null ? 0 : Math.min(time - lastTime, LONGEST_FRAME_MS);
            lastTime = time;
            setWalk((before) => {
                const state = stepWalk(before.state, targetRef.current, elapsed);
                return { state, skin: nextSkin(before.skin, pickedRef.current, state.tongue, elapsed / 1000) };
            });
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [reducedMotion]));

    // Heard as the tongue catches a new colour, not when it only stretches out of boredom.
    const isCaught = walk.state.tongue >= CAUGHT_FROM;
    const isNewColor = walk.skin !== picked;
    const wasCaughtRef = useRef(isCaught);
    useEffect(() => {
        if (isCaught && !wasCaughtRef.current && isNewColor) playSound('catch');
        wasCaughtRef.current = isCaught;
    }, [isCaught, isNewColor]);

    return reducedMotion ? { state: restingState(targetX), skin: picked } : walk;
};
