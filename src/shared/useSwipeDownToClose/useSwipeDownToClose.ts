import { useEffect, useRef } from 'react';
import { Animated, PanResponder } from 'react-native';
import type { GestureResponderHandlers, LayoutChangeEvent, PanResponderGestureState } from 'react-native';
import {
    SHEET_CLOSE_DISTANCE_PX,
    SHEET_CLOSE_SPEED,
    SHEET_DRAG_START_PX,
    SHEET_DRAG_ZONE_PX,
    SHEET_SLIDE_OUT_MS,
} from '@core/constants';

/** Options of {@link useSwipeDownToClose}. */
export interface SwipeDownToCloseOptions {
    /** Whether the sheet is open: it starts in place each time it opens. */
    visible: boolean;
    /** Height of the band at the sheet's top (grip and header) where a swipe down starts; defaults to SHEET_DRAG_ZONE_PX. */
    zoneHeight?: number;
    /** Off where the platform closes the sheet with a swipe of its own (an iOS page sheet). */
    enabled?: boolean;
}

/** What {@link useSwipeDownToClose} gives the sheet's outer view. */
export interface SwipeDownToClose {
    /** Spread on the sheet: they take a downward swipe that starts in its top band. */
    panHandlers: GestureResponderHandlers;
    /** The sheet's onLayout, for where its top band is and how far it slides out. */
    onLayout: (event: LayoutChangeEvent) => void;
    /** The sheet's style: it follows the finger down. */
    style: { transform: { translateY: Animated.Value }[] };
}

/** The part of a finger's move that decides on a sheet's swipe: where it is, how far it came and how fast. */
export type SheetGesture = Pick<PanResponderGestureState, 'moveY' | 'dx' | 'dy' | 'vy'>;

/**
 * Whether a finger's move is a swipe down that started on the sheet's top band.
 * @param gesture - The move so far
 * @param sheetTop - Where the sheet's top is on the screen
 * @param zoneHeight - Height of the band at its top where the swipe may start
 * @returns True when the sheet should follow the finger
 */
export const isSwipeDownFromTop = (gesture: SheetGesture, sheetTop: number, zoneHeight: number): boolean => {
    // Not `y0`: that is 0 until the sheet has taken the gesture, which is what is decided here (#357).
    const startY = gesture.moveY - gesture.dy;
    const startsInTopBand = startY - sheetTop < zoneHeight;
    const downwards = gesture.dy > SHEET_DRAG_START_PX && gesture.dy > Math.abs(gesture.dx);
    return startsInTopBand && downwards;
};

/**
 * Whether a sheet let go of closes: pulled far enough down, or flicked down.
 * @param gesture - The move when the finger left
 * @returns True to close it, false to spring back
 */
export const closesOnRelease = (gesture: SheetGesture): boolean =>
    gesture.dy > SHEET_CLOSE_DISTANCE_PX || (gesture.vy > SHEET_CLOSE_SPEED && gesture.dy > 0);

/**
 * Lets a sheet that slides up from the bottom be swiped down to close (#348),
 * as its look suggests. A swipe that starts on its top band (the grip and the
 * header) moves the sheet with the finger; let go far enough down, or with a
 * flick, it slides out and closes; otherwise it springs back. Taps on the
 * header's buttons work as before, and the content below keeps its own
 * scrolling and sliders.
 * @param onClose - Closes the sheet
 * @param options - Whether it is open, its top band, and whether the swipe is on
 * @returns Handlers, layout callback and style for the sheet's outer view
 */
export const useSwipeDownToClose = (onClose: () => void, options: SwipeDownToCloseOptions): SwipeDownToClose => {
    const { visible, zoneHeight = SHEET_DRAG_ZONE_PX, enabled = true } = options;
    const offset = useRef(new Animated.Value(0)).current;
    // Where the sheet's top is in its full-screen modal, and how tall it is.
    const frame = useRef({ top: 0, height: 0 });

    // Back in place each time it opens (it was left slid out when a swipe closed it).
    useEffect(() => {
        if (visible) offset.setValue(0);
    }, [visible, offset]);

    // The responder is made once; the latest options are read through a ref.
    const latest = useRef({ onClose, zoneHeight, enabled });
    latest.current = { onClose, zoneHeight, enabled };

    const springBack = (): void => {
        Animated.spring(offset, { toValue: 0, useNativeDriver: false, bounciness: 0 }).start();
    };

    const responder = useRef(PanResponder.create({
        // Capture: the move is taken from the header button it started on, which then is not pressed.
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
            latest.current.enabled && isSwipeDownFromTop(gesture, frame.current.top, latest.current.zoneHeight),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, gesture) => offset.setValue(Math.max(0, gesture.dy)),
        onPanResponderRelease: (_event, gesture) => {
            if (!closesOnRelease(gesture)) {
                springBack();
                return;
            }
            Animated.timing(offset, {
                toValue: frame.current.height || gesture.dy,
                duration: SHEET_SLIDE_OUT_MS,
                useNativeDriver: false,
            }).start(() => latest.current.onClose());
        },
        onPanResponderTerminate: springBack,
    })).current;

    const onLayout = (event: LayoutChangeEvent): void => {
        frame.current = { top: event.nativeEvent.layout.y, height: event.nativeEvent.layout.height };
    };

    return { panHandlers: responder.panHandlers, onLayout, style: { transform: [{ translateY: offset }] } };
};
