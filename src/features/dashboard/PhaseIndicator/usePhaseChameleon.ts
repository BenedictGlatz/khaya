import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useReducedMotion } from '@shared/useReducedMotion';
import { IDLE_ACTS, stepIdle } from './chameleonIdle';
import type { IdleState } from './chameleonIdle';
import { NOT_PETTED, isPetting, startPetting, stepPet, stopPetting } from './chameleonPet';
import type { PetState } from './chameleonPet';

const BLINK_MS = 130;
// Between two blinks passes at least this long, and up to this much more, so it does not look like a machine.
const BLINK_PAUSE_MS = 2400;
const BLINK_PAUSE_SPREAD_MS = 2400;
// The same for the time it stands still between two things it does by itself.
const FIRST_IDLE_PAUSE_MS = 1600;
const IDLE_PAUSE_MS = 3200;
const IDLE_PAUSE_SPREAD_MS = 3200;
// A frame that comes late counts as no longer than this.
const LONGEST_FRAME_MS = 50;

/** The chameleon on the branch at one moment, and what a finger on it does. */
export interface PhaseChameleonLife {
    isBlinking: boolean;
    pet: PetState;
    /** What it does by itself, null while it stands still. */
    idle: IdleState | null;
    onPressIn: () => void;
    onPressOut: () => void;
}

/**
 * Lets the chameleon on the branch blink, look around and stretch now and then, and enjoy being
 * stroked. The pauses run on timers and only the movements on animation frames, so a resting Start
 * page draws nothing in between. All of it stops when the page is left. With less motion asked for it
 * does nothing by itself, and a touch only makes it close its eyes happily for as long as the finger
 * stays.
 * @param isAway - Whether it is not on its branch right now (it licks the screen): then it does nothing here
 * @returns What it does now, and the handlers for the touch
 */
export const usePhaseChameleon = (isAway = false): PhaseChameleonLife => {
    const reducedMotion = useReducedMotion();
    const [isBlinking, setIsBlinking] = useState(false);
    const [pet, setPet] = useState<PetState>(NOT_PETTED);
    const [idle, setIdle] = useState<IdleState | null>(null);
    const petRef = useRef<PetState>(NOT_PETTED);
    const idleRef = useRef<IdleState | null>(null);
    const frameRef = useRef<number | null>(null);
    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const nextActRef = useRef(0);

    const showPet = (next: PetState): void => {
        petRef.current = next;
        setPet(next);
    };
    const showIdle = (next: IdleState | null): void => {
        idleRef.current = next;
        setIdle(next);
    };

    // Runs for as long as it is stroked or does something by itself.
    const run = useCallback((): void => {
        if (frameRef.current !== null) return;
        let lastTime: number | null = null;
        const tick = (time: number): void => {
            const elapsed = lastTime === null ? 0 : Math.min(time - lastTime, LONGEST_FRAME_MS);
            lastTime = time;
            if (isPetting(petRef.current)) showPet(stepPet(petRef.current, elapsed));
            if (idleRef.current) {
                showIdle(stepIdle(idleRef.current, elapsed));
                if (!idleRef.current) waitForIdleRef.current(IDLE_PAUSE_MS + Math.random() * IDLE_PAUSE_SPREAD_MS);
            }
            frameRef.current = isPetting(petRef.current) || idleRef.current ? requestAnimationFrame(tick) : null;
        };
        frameRef.current = requestAnimationFrame(tick);
    }, []);

    // One thing after the other; while it is stroked it waits another round.
    const waitForIdleRef = useRef<(pauseMs: number) => void>(() => undefined);
    waitForIdleRef.current = (pauseMs) => {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = setTimeout(() => {
            if (isPetting(petRef.current)) {
                waitForIdleRef.current(IDLE_PAUSE_MS);
                return;
            }
            showIdle({ act: IDLE_ACTS[nextActRef.current % IDLE_ACTS.length] ?? IDLE_ACTS[0], time: 0 });
            nextActRef.current += 1;
            run();
        }, pauseMs);
    };

    useFocusEffect(useCallback(() => {
        if (isAway) return undefined;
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
        if (!reducedMotion) {
            waitForBlink();
            waitForIdleRef.current(FIRST_IDLE_PAUSE_MS);
        }
        return () => {
            clearTimeout(timer);
            clearTimeout(idleTimerRef.current);
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
            frameRef.current = null;
            setIsBlinking(false);
            showIdle(null);
            showPet(NOT_PETTED);
        };
    }, [reducedMotion, isAway]));

    const onPressIn = (): void => {
        if (reducedMotion) {
            showPet({ ...NOT_PETTED, joy: 1 });
            return;
        }
        showPet(startPetting(petRef.current));
        run();
    };
    const onPressOut = (): void => showPet(reducedMotion ? NOT_PETTED : stopPetting(petRef.current));

    return { isBlinking, pet, idle, onPressIn, onPressOut };
};
