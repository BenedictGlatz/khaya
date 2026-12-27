import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { View } from 'react-native';
import type { WindowPoint } from './workoutDoneStore';

const LOOK_EVERY_MS = 50;

/**
 * Tells where a place within a view is in the window, once it stands still: the pager may still be turning to its page.
 * @param view - The view
 * @param place - The place from the view's top left corner; null while nobody asks
 * @param onStill - Called once for each place, with where it is
 */
export const useSpotInWindow = (view: RefObject<View | null>, place: WindowPoint | null, onStill: (spot: WindowPoint) => void): void => {
    const callback = useRef(onStill);
    useEffect(() => { callback.current = onStill; });
    const { x, y } = place ?? { x: null, y: null };
    useEffect(() => {
        if (x === null || y === null) return undefined;
        let before: WindowPoint | null = null;
        const timer = setInterval(() => {
            view.current?.measureInWindow((left, top, width) => {
                // A page that is not laid out yet has no width.
                if (width === 0) return;
                if (before && before.x === left && before.y === top) {
                    clearInterval(timer);
                    callback.current({ x: left + x, y: top + y });
                }
                before = { x: left, y: top };
            });
        }, LOOK_EVERY_MS);
        return () => clearInterval(timer);
    }, [view, x, y]);
};
