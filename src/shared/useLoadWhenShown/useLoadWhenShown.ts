import { useCallback, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * What {@link useLoadWhenShown} runs: loads data and may return a cleanup,
 * e.g. one that tells a load still under way that its result is no longer wanted.
 */
export type ShownLoader = () => void | (() => void);

/**
 * Loads a tab screen's data as soon as the screen is mounted, and again every
 * time it becomes the screen on display.
 *
 * The tab pager mounts every screen at the start, so that a swipe shows the
 * neighbour moving in. Loading only on focus left those neighbours empty
 * until the swipe had ended, and their content then jumped in. Loading on
 * mount fills them ahead; loading on focus picks up what other tabs changed.
 * The screen shown first loads twice at the start, which costs next to nothing.
 * @param load - Loads the data; keep it stable with useCallback
 * @param isShown - For a part of a screen that may be hidden: whether it is on display now
 */
export const useLoadWhenShown = (load: ShownLoader, isShown = true): void => {
    useEffect(() => load(), [load]);
    useFocusEffect(useCallback(() => (isShown ? load() : undefined), [load, isShown]));
};
