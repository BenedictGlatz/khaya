import React, { useRef } from 'react';
import type { ReactElement } from 'react';
import { PanResponder, View } from 'react-native';
import type { PanResponderGestureState } from 'react-native';
import { WEEK_SWIPE_START_PX } from '@core/constants';
import { usePauseTabSwipe } from '@navigation/usePauseTabSwipe';
import { weekSwipeStep } from '@features/diet/weekSwipe';
import type { WeekSwipeAreaProps } from './WeekSwipeArea.types';

// A move that is more sideways than up or down, and far enough to be meant.
const isSidewaysSwipe = (gesture: PanResponderGestureState): boolean =>
    Math.abs(gesture.dx) > WEEK_SWIPE_START_PX && Math.abs(gesture.dx) > Math.abs(gesture.dy);

/**
 * The planner's date area on the web, where a sideways swipe turns the week
 * (left: next, right: previous) instead of the tab. The web's tab pager is a
 * pan responder too, the outer one, so it would take any sideways move first:
 * while a finger is on the area, its swiping pauses. Taps on the controls inside work as before; a swipe
 * that starts on one turns the week without pressing it.
 * @param props - Component props, see WeekSwipeAreaProps in WeekSwipeArea.types.ts
 * @returns The area around the date controls
 */
const WeekSwipeArea = ({ onPrevious, onNext, children }: WeekSwipeAreaProps): ReactElement => {
    const tabSwipe = usePauseTabSwipe();

    // The responder is made once; the latest callbacks are read through a ref.
    const latest = useRef({ onPrevious, onNext, resumeTabSwipe: tabSwipe.resume });
    latest.current = { onPrevious, onNext, resumeTabSwipe: tabSwipe.resume };
    const swipe = useRef(PanResponder.create({
        // Capture: the move is taken from the button it started on.
        onMoveShouldSetPanResponderCapture: (_event, gesture) => isSidewaysSwipe(gesture),
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_event, gesture) => {
            const step = weekSwipeStep(gesture.dx, gesture.vx);
            if (step === 1) latest.current.onNext();
            if (step === -1) latest.current.onPrevious();
            latest.current.resumeTabSwipe();
        },
        onPanResponderTerminate: () => latest.current.resumeTabSwipe(),
    })).current;

    return (
        <View
            testID="week-swipe-area"
            onTouchStart={tabSwipe.pause}
            onTouchEnd={tabSwipe.resume}
            onTouchCancel={tabSwipe.resume}
            {...swipe.panHandlers}
        >
            {children}
        </View>
    );
};

export default WeekSwipeArea;
