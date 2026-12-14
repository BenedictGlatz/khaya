import React from 'react';
import type { ReactElement } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { MS_PER_SECOND, WEEK_SWIPE_START_NATIVE_PX, WEEK_SWIPE_VERTICAL_FAIL_PX } from '@core/constants';
import { useWeekSlide } from './useWeekSlide';
import type { WeekSwipeAreaProps } from './WeekSwipeArea.types';

/**
 * The planner's date area on iOS and Android, where a sideways swipe turns the
 * week (left: next, right: previous) instead of the tab. The tab pager is a
 * native view that takes a sideways move after Android's touch slop; this
 * gesture runs natively too and takes the move a little earlier, so the pager
 * never starts. A move up or down lets go, and taps reach the controls inside.
 * The dates follow the finger and slide to the new week, like the tabs.
 * @param props - Component props, see WeekSwipeAreaProps in WeekSwipeArea.types.ts
 * @returns The area around the date controls
 */
const WeekSwipeArea = ({ onPrevious, onNext, children }: WeekSwipeAreaProps): ReactElement => {
    const slide = useWeekSlide(onPrevious, onNext);
    const swipe = Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-WEEK_SWIPE_START_NATIVE_PX, WEEK_SWIPE_START_NATIVE_PX])
        .failOffsetY([-WEEK_SWIPE_VERTICAL_FAIL_PX, WEEK_SWIPE_VERTICAL_FAIL_PX])
        .onUpdate(event => slide.drag(event.translationX))
        .onEnd(event => slide.release(event.translationX, event.velocityX / MS_PER_SECOND));

    return (
        <GestureDetector gesture={swipe}>
            <View testID="week-swipe-area" collapsable={false} style={styles.clip} onLayout={slide.onLayout}>
                <Animated.View style={{ transform: [{ translateX: slide.offsetX }] }}>
                    {children}
                </Animated.View>
            </View>
        </GestureDetector>
    );
};

// The dates sliding out of the area are cut off at its edges.
const styles = StyleSheet.create({
    clip: { overflow: 'hidden' },
});

export default WeekSwipeArea;
