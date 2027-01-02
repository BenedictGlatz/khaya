// A page opened over the tabs says whether it has a wide button above the bottom bar, so that the chameleon sits on it.
import { useEffect, useSyncExternalStore } from 'react';

let hasButton = false;
const listeners = new Set<() => void>();

const tell = (next: boolean): void => {
    if (next === hasButton) return;
    hasButton = next;
    listeners.forEach(listener => listener());
};

/**
 * For the page: whether its button shows.
 * @param isShown - Whether it does
 */
export const useCoverButton = (isShown: boolean): void => {
    useEffect(() => {
        tell(isShown);
        return () => tell(false);
    }, [isShown]);
};

const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

/**
 * Whether the page over the tabs has a button above the bar.
 * @returns True while it shows
 */
export const useHasCoverButton = (): boolean => useSyncExternalStore(subscribe, () => hasButton, () => false);
