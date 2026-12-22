import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, PanResponder } from 'react-native';
import type { GestureResponderHandlers, LayoutChangeEvent, PanResponderGestureState } from 'react-native';
import {
    SHEET_CLOSE_DISTANCE_PX,
    SHEET_CLOSE_SPEED,
    SHEET_DRAG_START_PX,
    SHEET_DRAG_ZONE_PX,
    SHEET_SLIDE_IN_MS,
    SHEET_SLIDE_OUT_MS,
} from '@core/constants';
import { useReducedMotion } from '@shared/useReducedMotion';

/** Options of {@link useSheetMotion}. */
export interface SheetMotionOptions {
    /** Whether the sheet is open: it slides in when this turns true, and out when it turns false. */
    visible: boolean;
    /** Height of the band at the sheet's top (grip and header) where a swipe down starts; defaults to SHEET_DRAG_ZONE_PX. */
    zoneHeight?: number;
    /** Off where the platform moves the sheet and its backdrop itself (an iOS page sheet). */
    enabled?: boolean;
}

/** What {@link useSheetMotion} gives the sheet's outer view. */
export interface SheetMotion {
    /** Whether to show the modal: from the opening until the sheet has slid out. */
    mounted: boolean;
    /** The dimmed page's style: it fades in place while the sheet slides (#375). */
    backdropStyle: { opacity: Animated.Value };
    /** Spread on the sheet: they take a downward swipe that starts in its top band. */
    panHandlers: GestureResponderHandlers;
    /** The sheet's onLayout, for where its top band is and how far it slides out. */
    onLayout: (event: LayoutChangeEvent) => void;
    /** The sheet's style: it slides in and out, and follows the finger down. */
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
 * Moves a sheet that slides up from the bottom. Only the sheet slides; the dimmed page behind it
 * fades in place (#375), which a Modal's own slide cannot do, as it moves both. The sheet closes
 * with a swipe down (#348): one that starts on its top band (the grip and the header) moves the
 * sheet with the finger and lightens the page; let go far enough down, or with a flick, it slides
 * out and closes; otherwise it springs back. Taps on the header's buttons work as before, and the
 * content below keeps its own scrolling and sliders.
 * @param onClose - Closes the sheet
 * @param options - Whether it is open, its top band, and whether the motion is on
 * @returns Whether to mount the modal, and handlers, layout callback and styles for its parts
 */
export const useSheetMotion = (onClose: () => void, options: SheetMotionOptions): SheetMotion => {
    const { visible, zoneHeight = SHEET_DRAG_ZONE_PX, enabled = true } = options;
    // Read through a ref by the swipe responder, which is made only once.
    const reducedMotion = useRef(false);
    reducedMotion.current = useReducedMotion();
    // Until its height is known the sheet waits a screen's height down, out of sight.
    const offset = useRef(new Animated.Value(enabled ? Dimensions.get('window').height : 0)).current;
    const dim = useRef(new Animated.Value(enabled ? 0 : 1)).current;
    // Where the sheet's top is in its full-screen modal, and how tall it is; 0 while it is not laid out.
    const frame = useRef({ top: 0, height: 0 });
    // Set once a swipe slid the sheet out, so closing does not wait for a second slide.
    const swipedOut = useRef(false);

    // The modal stays until the sheet has slid out, so closing is two steps.
    const [mounted, setMounted] = useState(visible);
    if (visible && !mounted) setMounted(true);

    const move = (toOffset: number, toDim: number, duration: number): Animated.CompositeAnimation => {
        const timing = { duration: reducedMotion.current ? 0 : duration, easing: Easing.out(Easing.cubic), useNativeDriver: false };
        return Animated.parallel([
            Animated.timing(offset, { toValue: toOffset, ...timing }),
            Animated.timing(dim, { toValue: toDim, ...timing }),
        ]);
    };
    const slideIn = (): void => move(0, 1, SHEET_SLIDE_IN_MS).start();

    useEffect(() => {
        if (!enabled) {
            if (!visible) setMounted(false);
            return;
        }
        if (visible) {
            swipedOut.current = false;
            // Opened again while still sliding out: turn around. A new sheet slides in from onLayout.
            if (frame.current.height > 0) slideIn();
            return;
        }
        const finish = (): void => {
            frame.current = { top: 0, height: 0 };
            offset.setValue(Dimensions.get('window').height);
            dim.setValue(0);
            setMounted(false);
        };
        if (swipedOut.current || frame.current.height === 0) finish();
        else move(frame.current.height, 0, SHEET_SLIDE_OUT_MS).start(({ finished }) => { if (finished) finish(); });
        // eslint-disable-next-line react-hooks/exhaustive-deps -- runs only when the sheet opens or closes; the movers read refs
    }, [visible, enabled]);

    // The responder is made once; the latest options are read through a ref.
    const latest = useRef({ onClose, zoneHeight, enabled });
    latest.current = { onClose, zoneHeight, enabled };

    const springBack = (): void => {
        Animated.parallel([
            Animated.spring(offset, { toValue: 0, useNativeDriver: false, bounciness: 0 }),
            Animated.spring(dim, { toValue: 1, useNativeDriver: false, bounciness: 0 }),
        ]).start();
    };

    const responder = useRef(PanResponder.create({
        // Capture: the move is taken from the header button it started on, which then is not pressed.
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
            latest.current.enabled && isSwipeDownFromTop(gesture, frame.current.top, latest.current.zoneHeight),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, gesture) => {
            const pulled = Math.max(0, gesture.dy);
            offset.setValue(pulled);
            dim.setValue(Math.max(0, 1 - pulled / (frame.current.height || Dimensions.get('window').height)));
        },
        onPanResponderRelease: (_event, gesture) => {
            if (!closesOnRelease(gesture)) {
                springBack();
                return;
            }
            move(frame.current.height || gesture.dy, 0, SHEET_SLIDE_OUT_MS).start(() => {
                swipedOut.current = true;
                latest.current.onClose();
            });
        },
        onPanResponderTerminate: springBack,
    })).current;

    const onLayout = (event: LayoutChangeEvent): void => {
        const { y, height } = event.nativeEvent.layout;
        const isFirst = frame.current.height === 0;
        frame.current = { top: y, height };
        // Its height is known now: slide in from just below the screen.
        if (enabled && visible && isFirst && height > 0) {
            offset.setValue(height);
            slideIn();
        }
    };

    return { mounted, backdropStyle: { opacity: dim }, panHandlers: responder.panHandlers, onLayout, style: { transform: [{ translateY: offset }] } };
};
