import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { PAGE_SLIDE_DURATION_MS } from '@core/constants';
import { swipeStep } from './swipeStep';

// Driven from JavaScript on every platform: when the page has turned, the offset
// must go back to the middle in the very frame the new page is drawn, or the
// page after it would flash up. The native driver applies a reset a frame later.
const USE_NATIVE_DRIVER = false;

/** What SwipePages needs to slide the pages like the pages of the tab pager. */
export interface PageSlide {
    /** The sideways offset of the row of pages from the middle, for its transform. */
    offsetX: Animated.Value;
    /** The width of one page, 0 until measured. */
    width: number;
    /** Measures the area, since a page is as wide as the area. */
    onLayout: (event: LayoutChangeEvent) => void;
    /** Moves the pages with the finger. */
    drag: (distanceX: number) => void;
    /** Ends the swipe: slides on to the next or previous page, or back into place. */
    release: (distanceX: number, speedX: number) => void;
}

/**
 * The page swipe's movement, like the swipe between tabs: the previous, current
 * and next page lie side by side and follow the finger, so the neighbouring page
 * comes into view while dragging. A swipe that counts slides on until that page
 * fills the area, then the page turns; otherwise the row springs back.
 * @param onPrevious - Shows the previous page; left out where there is none
 * @param onNext - Shows the next page; left out where there is none
 * @param pageKey - Names the page shown (e.g. its first date); when it changes, the row is put back in the middle
 * @returns The offset and width to draw with, and the handlers of the swipe
 */
export const usePageSlide = (onPrevious: (() => void) | undefined, onNext: (() => void) | undefined, pageKey: string): PageSlide => {
    const offsetX = useRef(new Animated.Value(0)).current;
    const [width, setWidth] = useState(0);
    const widthRef = useRef(0);

    // The gesture handlers are made once; the latest callbacks are read through a ref.
    const latest = useRef({ onPrevious, onNext });
    latest.current = { onPrevious, onNext };

    // The new page is drawn in the middle: put the row back there before it is shown.
    useLayoutEffect(() => {
        offsetX.setValue(0);
    }, [pageKey, offsetX]);

    const onLayout = useCallback((event: LayoutChangeEvent) => {
        widthRef.current = event.nativeEvent.layout.width;
        setWidth(event.nativeEvent.layout.width);
    }, []);

    const drag = useCallback((distanceX: number) => {
        // At the first or last page the row stays where it is.
        const hasPage = distanceX > 0 ? latest.current.onPrevious : latest.current.onNext;
        offsetX.setValue(hasPage ? distanceX : 0);
    }, [offsetX]);

    const release = useCallback((distanceX: number, speedX: number) => {
        const step = swipeStep(distanceX, speedX);
        const turnPage = step === 1 ? latest.current.onNext : latest.current.onPrevious;

        if (step === 0 || !turnPage) {
            Animated.spring(offsetX, { toValue: 0, useNativeDriver: USE_NATIVE_DRIVER }).start();
            return;
        }
        // Not measured yet (as in tests): turn the page without a slide.
        if (widthRef.current === 0) {
            offsetX.setValue(0);
            turnPage();
            return;
        }

        // Next page lies to the right: the row slides left until it fills the area.
        Animated.timing(offsetX, {
            toValue: -step * widthRef.current,
            duration: PAGE_SLIDE_DURATION_MS,
            useNativeDriver: USE_NATIVE_DRIVER,
        }).start(({ finished }) => {
            if (finished) turnPage();
        });
    }, [offsetX]);

    return { offsetX, width, onLayout, drag, release };
};
