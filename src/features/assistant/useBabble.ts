import { useCallback, useRef } from 'react';
import { playSound, syllablesOf } from '@core/sound';

// Between the catch of the tongue and the first syllable.
const AFTER_CATCH_MS = 240;

/** The chameleon's voice. */
export interface Babble {
    /** Says a text in its own sounds, after the catch of its tongue when it caught something. */
    babble: (text: string, isCatch: boolean) => void;
    /** Falls silent. */
    hush: () => void;
}

/**
 * Lets the chameleon babble what it says (#559).
 * @returns Its voice
 */
export const useBabble = (): Babble => {
    const syllables = useRef<ReturnType<typeof setTimeout>[]>([]);
    const hush = useCallback((): void => {
        syllables.current.forEach(clearTimeout);
        syllables.current = [];
    }, []);
    const babble = useCallback((text: string, isCatch: boolean): void => {
        hush();
        if (isCatch) playSound('catch');
        const start = isCatch ? AFTER_CATCH_MS : 0;
        syllables.current = syllablesOf(text).map(({ sound, at, rate }) => setTimeout(() => playSound(sound, rate), start + at));
    }, [hush]);
    return { babble, hush };
};
