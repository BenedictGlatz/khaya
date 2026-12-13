import React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { loadTabOrder } from '@core/storage';
import { createLogger } from '@core/logger';
import { TAB_SWIPE_ACTIVATION_DISTANCE, TAB_SWIPE_VERTICAL_TOLERANCE } from '@core/constants';
import { neighbourTab, orderTabIds, swipeStep } from '@shared/BottomNav/tabOrder';
import type { SwipeStep, TabId } from '@shared/BottomNav/tabOrder';

const logger = createLogger('TabSwipeArea');

/** Props of {@link TabSwipeArea}. */
export interface TabSwipeAreaProps {
    /** The tab this screen belongs to. */
    activeTab: TabId;
    /** Opens a tab; the same handler the screen gives its bottom bar. */
    onTabPress: (tabId: TabId) => void;
    children: ReactNode;
}

/**
 * The content of a tab screen, made swipeable: a sideways swipe opens the
 * neighbouring tab, in the order the bottom bar shows, including an order the
 * user rearranged. Vertical scrolling inside keeps working, because a gesture
 * that moves up or down first is left to the scroll view.
 *
 * The bottom bar itself stays outside this area, so dragging a tab to reorder
 * it never turns into a swipe.
 * @param props - Component props, see {@link TabSwipeAreaProps}
 * @returns The swipeable area, filling the space it is given
 */
const TabSwipeArea = ({ activeTab, onTabPress, children }: TabSwipeAreaProps): ReactElement => {
    const goTo = async (step: SwipeStep): Promise<void> => {
        // Read the saved order at swipe time, so a reorder a moment ago already counts.
        const order = orderTabIds(await loadTabOrder());
        const target = neighbourTab(order, activeTab, step);
        if (target) onTabPress(target);
    };

    const swipe = Gesture.Pan()
        // Without Reanimated the callbacks run on the JavaScript thread.
        .runOnJS(true)
        .activeOffsetX([-TAB_SWIPE_ACTIVATION_DISTANCE, TAB_SWIPE_ACTIVATION_DISTANCE])
        .failOffsetY([-TAB_SWIPE_VERTICAL_TOLERANCE, TAB_SWIPE_VERTICAL_TOLERANCE])
        .onEnd(event => {
            const step = swipeStep(event.translationX, event.velocityX);
            if (step) {
                goTo(step).catch((error: unknown) => logger.warn('Tab swipe failed:', error));
            }
        });

    return (
        <GestureDetector gesture={swipe}>
            <View style={styles.area}>{children}</View>
        </GestureDetector>
    );
};

const styles = StyleSheet.create({
    area: {
        flex: 1,
    },
});

export default TabSwipeArea;
