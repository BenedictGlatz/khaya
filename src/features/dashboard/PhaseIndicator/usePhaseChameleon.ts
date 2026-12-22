import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useReducedMotion } from '@shared/useReducedMotion';
import { NOT_PETTED, isPetting, startPetting, stepPet, stopPetting } from './chameleonPet';
import type { PetState } from './chameleonPet';

const BLINK_MS = 130;
// Between two blinks passes at least this long, and up to this much more, so it does not look like a machine.
const BLINK_PAUSE_MS = 2400;
const BLINK_PAUSE_SPREAD_MS = 2400;
// A frame that comes late counts as no longer than this.
const LONGEST_FRAME_MS = 50;

/** The chameleon on the branch at one moment, and what a finger on it does. */
export interface PhaseChameleonLife {
    isBlinking: boolean;
    pet: PetState;
    onPressIn: () => void;
    onPressOut: () => void;
}

/**
 * Lets the chameleon on the branch blink now and then, and enjoy being stroked. Blinking runs on a
 * timer and only the stroking on animation frames, so a resting Start page draws next to nothing.
 * Both stop when the page is left. With less motion asked for it does not blink, and a touch only
 * makes it close its eyes happily for as long as the finger stays.
 * @returns What it does now, and the handlers for the touch
 */
export const usePhaseChameleon = (): PhaseChameleonLife => {
    const reducedMotion = useReducedMotion();
    const [isBlinking, setIsBlinking] = useState(false);
    const [pet, setPet] = useState<PetState>(NOT_PETTED);
    const petRef = useRef<PetState>(NOT_PETTED);
    const frameRef = useRef<number | null>(null);

    const show = (next: PetState): void => {
        petRef.current = next;
        setPet(next);
    };

    useFocusEffect(useCallback(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const waitForBlink = (): void => {
            timer = setTimeout(() => {
                setIsBlinking(true);
                timer = setTimeout(() => {
                    setIsBlinking(false);
                    waitForBlink();
                }, BLINK_MS);
            }, BLINK_PAUSE_MS + Math.random() * BLINK_PAUSE_SPREAD_MS);
        };
        if (!reducedMotion) waitForBlink();
        return () => {
            clearTimeout(timer);
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
            setIsBlinking(false);
            show(NOT_PETTED);
        };
    }, [reducedMotion]));

    const onPressIn = (): void => {
        if (reducedMotion) {
            show({ ...NOT_PETTED, joy: 1 });
            return;
        }
        show(startPetting(petRef.current));
        if (frameRef.current !== null) return;
        let lastTime: number | null = null;
        const tick = (time: number): void => {
            const elapsed = lastTime === null ? 0 : Math.min(time - lastTime, LONGEST_FRAME_MS);
            lastTime = time;
            show(stepPet(petRef.current, elapsed));
            frameRef.current = isPetting(petRef.current) ? requestAnimationFrame(tick) : null;
        };
        frameRef.current = requestAnimationFrame(tick);
    };
    const onPressOut = (): void => show(reducedMotion ? NOT_PETTED : stopPetting(petRef.current));

    return { isBlinking, pet, onPressIn, onPressOut };
};
