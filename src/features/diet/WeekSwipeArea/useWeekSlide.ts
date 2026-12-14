import { useCallback, useRef } from 'react';
import { Animated, Platform } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { WEEK_SLIDE_DURATION_MS } from '@core/constants';
import { weekSwipeStep } from '@features/diet/weekSwipe';

// The native driver moves the dates off the JS thread; the web has none.
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

/** What WeekSwipeArea needs to let the dates follow the finger and slide to the next week. */
export interface WeekSlide {
    /** The sideways offset of the dates, for their transform. */
    offsetX: Animated.Value;
    /** Measures the area, since a week slides by its whole width. */
    onLayout: (event: LayoutChangeEvent) => void;
    /** Moves the dates with the finger. */
    drag: (distanceX: number) => void;
    /** Ends the swipe: slides to the next or previous week, or back into place. */
    release: (distanceX: number, speedX: number) => void;
}

/**
 * The week swipe's movement, like the swipe between tabs: the dates follow the
 * finger; on a swipe that counts they slide out, the week turns and the new
 * dates slide in from the other side; otherwise they spring back.
 * @param onPrevious - Shows the previous week
 * @param onNext - Shows the next week
 * @returns The offset to draw with and the handlers of the swipe
 */
export const useWeekSlide = (onPrevious: () => void, onNext: () => void): WeekSlide => {
    const offsetX = useRef(new Animated.Value(0)).current;
    const width = useRef(0);

    // The gesture handlers are made once; the latest callbacks are read through a ref.
    const latest = useRef({ onPrevious, onNext });
    latest.current = { onPrevious, onNext };

    const onLayout = useCallback((event: LayoutChangeEvent) => {
        width.current = event.nativeEvent.layout.width;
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
        if (width.current === 0) {
            offsetX.setValue(0);
            turnWeek();
            return;
        }

        // Next week: the dates leave to the left and the new ones come from the right.
        const exitX = -step * width.current;
        const timing = (toValue: number) => Animated.timing(offsetX, {
            toValue,
            duration: WEEK_SLIDE_DURATION_MS,
            useNativeDriver: USE_NATIVE_DRIVER,
        });
        timing(exitX).start(({ finished }) => {
            if (!finished) return;
            turnWeek();
            offsetX.setValue(-exitX);
            timing(0).start();
        });
    }, [offsetX]);

    return { offsetX, onLayout, drag, release };
};
