import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { WeekStep } from '@features/diet/weekSwipe';
import type { WeekSlide } from './useWeekSlide';

// The weeks in the row, left to right.
const STEPS: WeekStep[] = [-1, 0, 1];
// Names of the weeks in the row, for tests.
const PAGE_NAMES: Record<WeekStep, string> = { [-1]: 'previous', 0: 'current', 1: 'next' };

/** Props of {@link WeekPages}. */
export interface WeekPagesProps {
    slide: WeekSlide;
    renderWeek: (step: WeekStep) => ReactNode;
}

/**
 * The previous, current and next week side by side, each as wide as the area,
 * with the current one in view: while dragging, the neighbour slides in beside
 * it, as the tabs do. Until the area is measured only the current week is drawn.
 * @param props - Component props, see {@link WeekPagesProps}
 * @returns The sliding row of weeks
 */
const WeekPages = ({ slide, renderWeek }: WeekPagesProps): ReactElement => {
    if (slide.width === 0) return <View>{renderWeek(0)}</View>;

    return (
        <Animated.View style={[styles.row, { width: slide.width * STEPS.length, marginLeft: -slide.width, transform: [{ translateX: slide.offsetX }] }]}>
            {STEPS.map(step => (
                // Only the week shown can be reached by screen readers and taps.
                <View
                    key={step}
                    testID={`week-page-${PAGE_NAMES[step]}`}
                    style={{ width: slide.width }}
                    pointerEvents={step === 0 ? 'auto' : 'none'}
                    importantForAccessibility={step === 0 ? 'auto' : 'no-hide-descendants'}
                    accessibilityElementsHidden={step !== 0}
                >
                    {renderWeek(step)}
                </View>
            ))}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    row: { flexDirection: 'row' },
});

export default WeekPages;
