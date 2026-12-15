import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { MS_PER_SECOND, WEEK_SWIPE_START_NATIVE_PX, WEEK_SWIPE_VERTICAL_FAIL_PX } from '@core/constants';
import { useWeekSlide } from './useWeekSlide';
import WeekPages from './WeekPages';
import type { WeekSwipeAreaProps } from './WeekSwipeArea.types';

/**
 * The planner's date area on iOS and Android, where a sideways swipe turns the
 * week (left: next, right: previous) instead of the tab. The tab pager is a
 * native view that takes a sideways move after Android's touch slop; this
 * gesture runs natively too and takes the move a little earlier, so the pager
 * never starts. A move up or down lets go, and taps reach the controls inside.
 * Only the day row slides: the neighbouring week comes in beside it under the
 * finger, like the tabs, while the month row above stays where it is.
 * @param props - Component props, see WeekSwipeAreaProps in WeekSwipeArea.types.ts
 * @returns The area around the date controls
 */
const WeekSwipeArea = ({ onPrevious, onNext, weekKey, renderWeek }: WeekSwipeAreaProps): ReactElement => {
    const slide = useWeekSlide(onPrevious, onNext, weekKey);
    const swipe = Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-WEEK_SWIPE_START_NATIVE_PX, WEEK_SWIPE_START_NATIVE_PX])
        .failOffsetY([-WEEK_SWIPE_VERTICAL_FAIL_PX, WEEK_SWIPE_VERTICAL_FAIL_PX])
        .onUpdate(event => slide.drag(event.translationX))
        .onEnd(event => slide.release(event.translationX, event.velocityX / MS_PER_SECOND));

    return (
        <GestureDetector gesture={swipe}>
            <View testID="week-swipe-area" collapsable={false} style={styles.clip} onLayout={slide.onLayout}>
                <WeekPages slide={slide} renderWeek={renderWeek} />
            </View>
        </GestureDetector>
    );
};

// The neighbouring weeks lie outside the area and are cut off at its edges.
const styles = StyleSheet.create({
    clip: { overflow: 'hidden' },
});

export default WeekSwipeArea;
