import React, { useRef } from 'react';
import type { ReactElement } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { PanResponderGestureState } from 'react-native';
import { PAGE_SWIPE_START_PX } from '@core/constants';
import { usePauseTabSwipe } from '@navigation/usePauseTabSwipe';
import { usePageSlide } from './usePageSlide';
import PageRow from './PageRow';
import type { SwipePagesProps } from './SwipePages.types';

// A move that is more sideways than up or down, and far enough to be meant.
const isSidewaysSwipe = (gesture: PanResponderGestureState): boolean =>
    Math.abs(gesture.dx) > PAGE_SWIPE_START_PX && Math.abs(gesture.dx) > Math.abs(gesture.dy);

/**
 * An area on the web where a sideways swipe turns the page
 * (left: next, right: previous) instead of the tab. The web's tab pager is a
 * pan responder too, the outer one, so it would take any sideways move first:
 * while a finger is on the area, its swiping pauses. Taps on the controls inside work as before; a swipe
 * that starts on one turns the page without pressing it. The
 * neighbouring page comes in beside the one shown under the finger, like the tabs.
 * @param props - Component props, see SwipePagesProps in SwipePages.types.ts
 * @returns The area with the page shown
 */
const SwipePages = ({ onPrevious, onNext, pageKey, renderPage, isClipped = true, isFilling = false, keyOf, isPaused = false, testID }: SwipePagesProps): ReactElement => {
    const tabSwipe = usePauseTabSwipe();
    const slide = usePageSlide(onPrevious, onNext, pageKey);

    // The responder is made once; the latest callbacks are read through a ref.
    const latest = useRef({ slide, isPaused, resumeTabSwipe: tabSwipe.resume });
    latest.current = { slide, isPaused, resumeTabSwipe: tabSwipe.resume };
    const swipe = useRef(PanResponder.create({
        // Capture: the move is taken from the button it started on.
        onMoveShouldSetPanResponderCapture: (_event, gesture) => !latest.current.isPaused && isSidewaysSwipe(gesture),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, gesture) => latest.current.slide.drag(gesture.dx),
        onPanResponderRelease: (_event, gesture) => {
            latest.current.slide.release(gesture.dx, gesture.vx);
            latest.current.resumeTabSwipe();
        },
        onPanResponderTerminate: () => {
            latest.current.slide.release(0, 0);
            latest.current.resumeTabSwipe();
        },
    })).current;

    return (
        <View
            testID={testID}
            onTouchStart={tabSwipe.pause}
            onTouchEnd={tabSwipe.resume}
            onTouchCancel={tabSwipe.resume}
            onLayout={slide.onLayout}
            style={[isClipped ? styles.clip : null, isFilling ? styles.filling : null]}
            {...swipe.panHandlers}
        >
            <PageRow slide={slide} renderPage={renderPage} isFilling={isFilling} keyOf={keyOf} />
        </View>
    );
};

// The neighbouring pages lie outside the area and are cut off at its edges.
const styles = StyleSheet.create({
    clip: { overflow: 'hidden' },
    filling: { flex: 1 },
});

export default SwipePages;
