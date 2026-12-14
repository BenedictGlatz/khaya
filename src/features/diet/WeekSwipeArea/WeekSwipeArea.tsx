import React from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { MS_PER_SECOND, WEEK_SWIPE_START_NATIVE_PX, WEEK_SWIPE_VERTICAL_FAIL_PX } from '@core/constants';
import { weekSwipeStep } from '@features/diet/weekSwipe';
import type { WeekSwipeAreaProps } from './WeekSwipeArea.types';

/**
 * The planner's date area on iOS and Android, where a sideways swipe turns the
 * week (left: next, right: previous) instead of the tab. The tab pager is a
 * native view that takes a sideways move after Android's touch slop; this
 * gesture runs natively too and takes the move a little earlier, so the pager
 * never starts. A move up or down lets go, and taps reach the controls inside.
 * @param props - Component props, see WeekSwipeAreaProps in WeekSwipeArea.types.ts
 * @returns The area around the date controls
 */
const WeekSwipeArea = ({ onPrevious, onNext, children }: WeekSwipeAreaProps): ReactElement => {
    const swipe = Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-WEEK_SWIPE_START_NATIVE_PX, WEEK_SWIPE_START_NATIVE_PX])
        .failOffsetY([-WEEK_SWIPE_VERTICAL_FAIL_PX, WEEK_SWIPE_VERTICAL_FAIL_PX])
        .onEnd(event => {
            const step = weekSwipeStep(event.translationX, event.velocityX / MS_PER_SECOND);
            if (step === 1) onNext();
            if (step === -1) onPrevious();
        });

    return (
        <GestureDetector gesture={swipe}>
            <View testID="week-swipe-area" collapsable={false}>
                {children}
            </View>
        </GestureDetector>
    );
};

export default WeekSwipeArea;
