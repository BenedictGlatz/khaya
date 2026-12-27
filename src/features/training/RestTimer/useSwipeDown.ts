import { useRef, useState } from 'react';
import { PanResponder } from 'react-native';
import type { GestureResponderHandlers } from 'react-native';
import { SHEET_DRAG_START_PX } from '@core/constants';
import { closesOnRelease } from '@shared/useSheetMotion';

/** What {@link useSwipeDown} gives. */
export interface SwipeDown {
    /** Whether the finger is on it. */
    isHeld: boolean;
    /** How far the finger has pulled, or had when it let go. */
    pulled: number;
    panHandlers: GestureResponderHandlers;
}

/**
 * A swipe down on something that has nothing to scroll, so that it can begin anywhere on it.
 * @param onRelease - Called when the finger lets go: whether that was far or fast enough to put it away
 * @returns See {@link SwipeDown}
 */
export const useSwipeDown = (onRelease: (isAway: boolean) => void): SwipeDown => {
    const [{ pulled, isHeld }, setPull] = useState({ pulled: 0, isHeld: false });
    // The responder is made once; the latest callback is read through a ref.
    const latest = useRef(onRelease);
    latest.current = onRelease;
    const letGo = (isAway: boolean): void => {
        setPull(before => ({ ...before, isHeld: false }));
        latest.current(isAway);
    };
    const responder = useRef(PanResponder.create({
        // Capture: the move is taken from the button it began on, which then is not pressed.
        onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) => dy > SHEET_DRAG_START_PX && dy > Math.abs(dx),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, { dy }) => setPull({ pulled: Math.max(0, dy), isHeld: true }),
        onPanResponderRelease: (_event, gesture) => letGo(closesOnRelease(gesture)),
        onPanResponderTerminate: () => letGo(false),
    })).current;
    return { isHeld, pulled, panHandlers: responder.panHandlers };
};
