import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { playSound, prepareLickSounds } from '@core/sound';
import { useReducedMotion } from '@shared/useReducedMotion';
import { LICK_REST_MS, drawLick, patsUntilLick } from './lickOdds';
import type { LickKind } from './lickOdds';
import { endLick, startLick, useLick } from './lickStore';
import type { Lick } from './lickStore';

// After the last pat it enjoys it a moment longer, then it turns to the viewer.
const AFTER_PAT_MS = 1300;
// Every pat in a row sounds a little higher than the one before, until it was left alone this long.
const HIGHER_BY = 0.05;
const HIGHEST_PATS = 7;
const PATS_IN_A_ROW_MS = 1500;

declare global {
    /** While developing: `lickNext('blackHole')` in the console makes the next pat bring this one. */
    // eslint-disable-next-line no-var -- only a `var` declares a property of globalThis
    var lickNext: ((kind: LickKind) => void) | undefined;
}

/**
 * What a chameleon to be patted needs for it. Nobody uses it at the moment: the one on Start's goal phase did, and went with
 * its branch (ADR 0091). Where the licking goes instead is open (#621).
 */
export interface LickTrigger {
    /** While it licks, it is painted by LickHost, not where it sits. */
    isLicking: boolean;
    onPat: () => void;
    onPatEnd: () => void;
}

/**
 * Counts the pats and lets the chameleon lick the screen after a few of them; not with less motion
 * asked for, and not again right after the last time.
 * @param locate - Finds out where the chameleon is in the window, and calls back with it
 * @returns Whether it licks now, and what to call when it is patted
 */
export const useLickTrigger = (locate: (found: (place: Pick<Lick, 'feet' | 'unit'>) => void) => void): LickTrigger => {
    const reducedMotion = useReducedMotion();
    const isLicking = useLick() !== null;
    const [firstPats] = useState(() => patsUntilLick(Math.random()));
    const patsLeft = useRef(firstPats);
    const last = useRef<LickKind | null>(null);
    const forced = useRef<LickKind | null>(null);
    const restsUntil = useRef(0);
    const patsInARow = useRef(0);
    const lastPatAt = useRef(0);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => {
        if (!__DEV__) return undefined;
        globalThis.lickNext = (kind) => {
            forced.current = kind;
            patsLeft.current = 1;
            restsUntil.current = 0;
        };
        return () => { globalThis.lickNext = undefined; };
    }, []);

    // Leaving the page ends it, whatever it is doing.
    useFocusEffect(useCallback(() => () => {
        clearTimeout(timer.current);
        endLick();
    }, []));

    const onPat = (): void => {
        clearTimeout(timer.current);
        const now = Date.now();
        patsInARow.current = now - lastPatAt.current < PATS_IN_A_ROW_MS ? Math.min(HIGHEST_PATS, patsInARow.current + 1) : 0;
        lastPatAt.current = now;
        playSound('pat', 1 + HIGHER_BY * patsInARow.current);
        if (reducedMotion || now < restsUntil.current) return;
        patsLeft.current -= 1;
    };
    const onPatEnd = (): void => {
        prepareLickSounds();
        if (reducedMotion || patsLeft.current > 0) return;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => locate((place) => {
            const kind = forced.current ?? drawLick(Math.random(), last.current);
            forced.current = null;
            last.current = kind;
            patsLeft.current = patsUntilLick(Math.random());
            restsUntil.current = Date.now() + LICK_REST_MS;
            startLick({ kind, ...place });
        }), AFTER_PAT_MS);
    };
    return { isLicking, onPat, onPatEnd };
};
