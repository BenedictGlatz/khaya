import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { WEEK_SLIDE_DURATION_MS } from '@core/constants';
import { weekSwipeStep } from '@features/diet/weekSwipe';

// Driven from JavaScript on every platform: when the week has turned, the offset
// must go back to the middle in the very frame the new week is drawn, or the
// week after it would flash up. The native driver applies a reset a frame later.
const USE_NATIVE_DRIVER = false;

/** What WeekSwipeArea needs to slide the weeks like the pages of the tab pager. */
export interface WeekSlide {
    /** The sideways offset of the row of weeks from the middle, for its transform. */
    offsetX: Animated.Value;
    /** The width of one week, 0 until measured. */
    width: number;
    /** Measures the area, since a week is as wide as the area. */
    onLayout: (event: LayoutChangeEvent) => void;
    /** Moves the weeks with the finger. */
    drag: (distanceX: number) => void;
    /** Ends the swipe: slides on to the next or previous week, or back into place. */
    release: (distanceX: number, speedX: number) => void;
}

/**
 * The week swipe's movement, like the swipe between tabs: the previous, current
 * and next week lie side by side and follow the finger, so the neighbouring week
 * comes into view while dragging. A swipe that counts slides on until that week
 * fills the area, then the week turns; otherwise the row springs back.
 * @param onPrevious - Shows the previous week
 * @param onNext - Shows the next week
 * @param weekKey - Names the week shown (e.g. its first date); when it changes, the row is put back in the middle
 * @returns The offset and width to draw with, and the handlers of the swipe
 */
export const useWeekSlide = (onPrevious: () => void, onNext: () => void, weekKey: string): WeekSlide => {
    const offsetX = useRef(new Animated.Value(0)).current;
    const [width, setWidth] = useState(0);
    const widthRef = useRef(0);

    // The gesture handlers are made once; the latest callbacks are read through a ref.
    const latest = useRef({ onPrevious, onNext });
    latest.current = { onPrevious, onNext };

    // The new week is drawn in the middle: put the row back there before it is shown.
    useLayoutEffect(() => {
        offsetX.setValue(0);
    }, [weekKey, offsetX]);

    const onLayout = useCallback((event: LayoutChangeEvent) => {
        widthRef.current = event.nativeEvent.layout.width;
        setWidth(event.nativeEvent.layout.width);
    }, []);

    const drag = useCallback((distanceX: number) => offsetX.setValue(distanceX), [offsetX]);

    const release = useCallback((distanceX: number, speedX: number) => {
        const step = weekSwipeStep(distanceX, speedX);
        const turnWeek = step === 1 ? latest.current.onNext : latest.current.onPrevious;

        if (step === 0) {
            Animated.spring(offsetX, { toValue: 0, useNativeDriver: USE_NATIVE_DRIVER }).start();
            return;
        }
        // Not measured yet (as in tests): turn the week without a slide.
        if (widthRef.current === 0) {
            offsetX.setValue(0);
            turnWeek();
            return;
        }

        // Next week lies to the right: the row slides left until it fills the area.
        Animated.timing(offsetX, {
            toValue: -step * widthRef.current,
            duration: WEEK_SLIDE_DURATION_MS,
            useNativeDriver: USE_NATIVE_DRIVER,
        }).start(({ finished }) => {
            if (finished) turnWeek();
        });
    }, [offsetX]);

    return { offsetX, width, onLayout, drag, release };
};
