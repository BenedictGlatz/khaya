import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { PageStep } from './swipeStep';
import type { PageSlide } from './usePageSlide';

// The pages in the row, left to right.
const STEPS: PageStep[] = [-1, 0, 1];
// Names of the pages in the row, for tests.
const PAGE_NAMES: Record<PageStep, string> = { [-1]: 'previous', 0: 'current', 1: 'next' };

/** Props of {@link PageRow}. */
export interface PageRowProps {
    slide: PageSlide;
    renderPage: (step: PageStep) => ReactNode;
}

/**
 * The previous, current and next page side by side, each as wide as the area,
 * with the current one in view: while dragging, the neighbour slides in beside
 * it, as the tabs do. Until the area is measured only the current page is drawn.
 * @param props - Component props, see {@link PageRowProps}
 * @returns The sliding row of pages
 */
const PageRow = ({ slide, renderPage }: PageRowProps): ReactElement => {
    if (slide.width === 0) return <View>{renderPage(0)}</View>;

    return (
        <Animated.View style={{ width: slide.width, transform: [{ translateX: slide.offsetX }] }}>
            {STEPS.map(step => (
                // Only the page shown can be reached by screen readers and taps.
                <View
                    key={step}
                    testID={`swipe-page-${PAGE_NAMES[step]}`}
                    // The neighbours hang beside the page shown, which alone gives the row its height.
                    style={[{ width: slide.width }, step === 0 ? null : [styles.neighbour, { left: step * slide.width }]]}
                    pointerEvents={step === 0 ? 'auto' : 'none'}
                    importantForAccessibility={step === 0 ? 'auto' : 'no-hide-descendants'}
                    accessibilityElementsHidden={step !== 0}
                >
                    {renderPage(step)}
                </View>
            ))}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    neighbour: { position: 'absolute', top: 0 },
});

export default PageRow;
