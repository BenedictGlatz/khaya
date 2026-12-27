import React from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { MS_PER_SECOND, PAGE_SWIPE_START_NATIVE_PX, PAGE_SWIPE_VERTICAL_FAIL_PX } from '@core/constants';
import { usePageSlide } from './usePageSlide';
import PageRow from './PageRow';
import type { SwipePagesProps } from './SwipePages.types';

/**
 * An area on iOS and Android where a sideways swipe turns the
 * page: the planner's weeks, the months of the training calendar (left: next, right: previous) instead of the tab. The tab pager is a
 * native view that takes a sideways move after Android's touch slop; this
 * gesture runs natively too and takes the move a little earlier, so the pager
 * never starts. A move up or down lets go, and taps reach the controls inside.
 * The neighbouring page comes in beside the one shown under the finger, like the tabs.
 * @param props - Component props, see SwipePagesProps in SwipePages.types.ts
 * @returns The area with the page shown
 */
const SwipePages = ({ onPrevious, onNext, pageKey, renderPage, isClipped = true, isFilling = false, keyOf, isPaused = false, testID }: SwipePagesProps): ReactElement => {
    const slide = usePageSlide(onPrevious, onNext, pageKey);
    const swipe = Gesture.Pan()
        .runOnJS(true)
        .enabled(!isPaused)
        .activeOffsetX([-PAGE_SWIPE_START_NATIVE_PX, PAGE_SWIPE_START_NATIVE_PX])
        .failOffsetY([-PAGE_SWIPE_VERTICAL_FAIL_PX, PAGE_SWIPE_VERTICAL_FAIL_PX])
        .onUpdate(event => slide.drag(event.translationX))
        .onEnd(event => slide.release(event.translationX, event.velocityX / MS_PER_SECOND));

    return (
        <GestureDetector gesture={swipe}>
            <View testID={testID} collapsable={false} style={[isClipped ? styles.clip : null, isFilling ? styles.filling : null]} onLayout={slide.onLayout}>
                <PageRow slide={slide} renderPage={renderPage} isFilling={isFilling} keyOf={keyOf} />
            </View>
        </GestureDetector>
    );
};

// The neighbouring pages lie outside the area and are cut off at its edges.
const styles = StyleSheet.create({
    clip: { overflow: 'hidden' },
    filling: { flex: 1 },
});

export default SwipePages;
