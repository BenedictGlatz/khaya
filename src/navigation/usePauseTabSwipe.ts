import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { MaterialTopTabNavigationProp } from '@react-navigation/material-top-tabs';
import type { TabParamList } from './types';

/** What {@link usePauseTabSwipe} returns. */
export interface TabSwipePause {
    /** Stops sideways swipes from changing the tab, while a finger is on a control with a swipe of its own. */
    pause: () => void;
    /** Lets sideways swipes change the tab again. */
    resume: () => void;
}

/**
 * Lets a part of a tab screen keep a sideways swipe to itself (the planner's
 * week bar): the pager would take any sideways move first, as it is the outer
 * view, so its swiping is paused while a finger is on that part.
 * @returns Functions to pause and resume the tab swipe
 */
export const usePauseTabSwipe = (): TabSwipePause => {
    const navigation = useNavigation<MaterialTopTabNavigationProp<TabParamList>>();
    const pause = useCallback(() => navigation.setOptions({ swipeEnabled: false }), [navigation]);
    const resume = useCallback(() => navigation.setOptions({ swipeEnabled: true }), [navigation]);
    return { pause, resume };
};
