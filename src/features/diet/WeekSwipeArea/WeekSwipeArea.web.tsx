import React, { useRef } from 'react';
import type { ReactElement } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { PanResponderGestureState } from 'react-native';
import { WEEK_SWIPE_START_PX } from '@core/constants';
import { usePauseTabSwipe } from '@navigation/usePauseTabSwipe';
import { useWeekSlide } from './useWeekSlide';
import WeekPages from './WeekPages';
import type { WeekSwipeAreaProps } from './WeekSwipeArea.types';

// A move that is more sideways than up or down, and far enough to be meant.
const isSidewaysSwipe = (gesture: PanResponderGestureState): boolean =>
    Math.abs(gesture.dx) > WEEK_SWIPE_START_PX && Math.abs(gesture.dx) > Math.abs(gesture.dy);

/**
 * The planner's date area on the web, where a sideways swipe turns the week
 * (left: next, right: previous) instead of the tab. The web's tab pager is a
 * pan responder too, the outer one, so it would take any sideways move first:
 * while a finger is on the area, its swiping pauses. Taps on the controls inside work as before; a swipe
 * that starts on one turns the week without pressing it. Only the day row
 * slides: the neighbouring week comes in beside it under the finger, like the tabs.
 * @param props - Component props, see WeekSwipeAreaProps in WeekSwipeArea.types.ts
 * @returns The area around the date controls
 */
const WeekSwipeArea = ({ onPrevious, onNext, weekKey, renderWeek }: WeekSwipeAreaProps): ReactElement => {
    const tabSwipe = usePauseTabSwipe();
    const slide = useWeekSlide(onPrevious, onNext, weekKey);

    // The responder is made once; the latest callbacks are read through a ref.
    const latest = useRef({ slide, resumeTabSwipe: tabSwipe.resume });
    latest.current = { slide, resumeTabSwipe: tabSwipe.resume };
    const swipe = useRef(PanResponder.create({
        // Capture: the move is taken from the button it started on.
        onMoveShouldSetPanResponderCapture: (_event, gesture) => isSidewaysSwipe(gesture),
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
            testID="week-swipe-area"
            onTouchStart={tabSwipe.pause}
            onTouchEnd={tabSwipe.resume}
            onTouchCancel={tabSwipe.resume}
            onLayout={slide.onLayout}
            style={styles.clip}
            {...swipe.panHandlers}
        >
            <WeekPages slide={slide} renderWeek={renderWeek} />
        </View>
    );
};

// The neighbouring weeks lie outside the area and are cut off at its edges.
const styles = StyleSheet.create({
    clip: { overflow: 'hidden' },
});

export default WeekSwipeArea;
