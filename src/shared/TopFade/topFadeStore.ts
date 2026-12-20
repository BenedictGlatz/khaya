import { useSyncExternalStore } from 'react';

// Whether a screen has asked to hide the fade under the status bar, and who listens.
let hidden = false;
const listeners = new Set<() => void>();

/**
 * Hides or shows the fade under the status bar, for a screen whose top is a
 * coloured header running up to the screen's edge (the shopping list's).
 * @param next - True to hide it, false to show it again
 */
export const setTopFadeHidden = (next: boolean): void => {
    if (next === hidden) return;
    hidden = next;
    for (const listener of listeners) listener();
};

/**
 * Whether the fade is hidden now; re-renders when that changes.
 * @returns True while a screen has it hidden
 */
export const useTopFadeHidden = (): boolean => useSyncExternalStore(
    listener => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    },
    () => hidden,
);
