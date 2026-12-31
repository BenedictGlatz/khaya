import { useRef, useState } from 'react';
import { Animated, PanResponder } from 'react-native';
import type { GestureResponderHandlers, LayoutChangeEvent } from 'react-native';
import { nearestPlace, roomShift } from './dragOrder';
import { setPageScrollBlocked } from './pageScroll';
import { clearTextSelection, releaseTextFocus } from './textFocus';

/** What {@link useDragReorder} hands the list. */
export interface DragReorder {
    /** The row being held, as its index in the list, or null. */
    draggedIndex: number | null;
    /** Picks a row up; call it from the row's long press. Scrolling stops from here on. */
    start: (index: number) => void;
    /** Puts the row back without moving anything. */
    cancel: () => void;
    /** Call from the row's onPressOut: a finger lifted without moving puts the row back. */
    release: () => void;
    /** Call from the row's onPressIn: ends a text selection, so a long press is not the browser's. */
    pressIn: () => void;
    /** Spread on the view around the rows: it follows the finger while a row is held. */
    panHandlers: GestureResponderHandlers;
    /** The onLayout of a row, by its index in the list. */
    rowLayout: (index: number) => (event: LayoutChangeEvent) => void;
    /** The style that moves a row: under the finger when held, aside when making room. Use on an Animated.View. */
    rowMotion: (index: number) => { transform: { translateY: Animated.Value }[]; zIndex: number };
}

/** What a list may do with the held row beyond sorting it (#565). */
export interface DragExtras {
    /** The finger moved while a row is held: where it is, in the window. */
    onFinger?: (index: number, fingerY: number) => void;
    /** The row was let go at this place in the window. True when that was somewhere outside the list that took it: then it is not sorted. */
    onDrop?: (index: number, fingerY: number) => boolean;
}

// How long a row takes to slide aside for the held one.
const MAKE_ROOM_MS = 150;

/**
 * Reordering a list by dragging, as on a phone's home screen: a long press
 * picks a row up, it follows the finger, the rows it passes slide aside, and
 * letting go reports the move once. The list should then show its new order at
 * once (in the same update), since every row moves back to its own place then.
 * Each place is where a row was when the finger began to move, so a list may
 * change its look after the long press (the shopping list folds up) before that.
 * @param count - How many rows the list has
 * @param onMove - Called on letting go with the row's index and its new place, when it moved
 * @param extras - What else to do with the held row, see {@link DragExtras}
 * @returns The held row and the handlers and styles for the rows
 */
export const useDragReorder = (count: number, onMove: (fromIndex: number, toIndex: number) => void, extras: DragExtras = {}): DragReorder => {
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    // Refs for the responder below, which is created once.
    const layouts = useRef<{ y: number; height: number }[]>([]);
    const offsets = useRef<Animated.Value[]>([]);
    const shifts = useRef<number[]>([]);
    const drag = useRef<{ index: number; place: number; centers: number[] } | null>(null);
    // Whether the finger has moved since the long press, so this view follows it.
    const following = useRef(false);
    const onMoveRef = useRef(onMove);
    onMoveRef.current = onMove;
    const extrasRef = useRef(extras);
    extrasRef.current = extras;
    const countRef = useRef(count);
    countRef.current = count;

    const offsetOf = (index: number): Animated.Value => {
        let offset = offsets.current[index];
        if (!offset) {
            offset = new Animated.Value(0);
            offsets.current[index] = offset;
        }
        return offset;
    };

    const finish = (report: boolean): void => {
        const current = drag.current;
        drag.current = null;
        following.current = false;
        setPageScrollBlocked(false);
        // Every row back to its own place, in the same update as the list's new order.
        for (const offset of offsets.current) offset?.setValue(0);
        shifts.current = [];
        setDraggedIndex(null);
        if (report && current && current.place !== current.index) onMoveRef.current(current.index, current.place);
    };

    const start = (index: number): void => {
        drag.current = { index, place: index, centers: [] };
        // Typing and selecting end: the held row has the finger now.
        releaseTextFocus();
        setPageScrollBlocked(true);
        setDraggedIndex(index);
    };

    const responder = useRef(PanResponder.create({
        // Takes the move from the pressed row once a row is picked up, and keeps it.
        onMoveShouldSetPanResponderCapture: () => drag.current !== null,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
            following.current = true;
            const current = drag.current;
            if (!current) return;
            // The rows' centres now are the places the row can be dropped at.
            current.centers = [];
            for (let row = 0; row < countRef.current; row++) {
                const layout = layouts.current[row];
                current.centers.push(layout ? layout.y + layout.height / 2 : 0);
            }
        },
        onPanResponderMove: (_event, gesture) => {
            const current = drag.current;
            if (!current) return;
            offsetOf(current.index).setValue(gesture.dy);
            extrasRef.current.onFinger?.(current.index, gesture.moveY);
            current.place = nearestPlace(current.centers, current.index, gesture.dy);
            // The rows between the start and the finger slide aside.
            for (let row = 0; row < current.centers.length; row++) {
                if (row === current.index) continue;
                const shift = roomShift(row, current.index, current.place, current.centers);
                if ((shifts.current[row] ?? 0) === shift) continue;
                shifts.current[row] = shift;
                Animated.timing(offsetOf(row), { toValue: shift, duration: MAKE_ROOM_MS, useNativeDriver: false }).start();
            }
        },
        onPanResponderRelease: (_event, gesture) => {
            const current = drag.current;
            const isTaken = current !== null && extrasRef.current.onDrop?.(current.index, gesture.moveY) === true;
            finish(!isTaken);
        },
        onPanResponderTerminate: () => finish(false),
    })).current;

    return {
        draggedIndex,
        start,
        cancel: () => finish(false),
        // The pressed row lets go both when the finger lifts and when this view takes
        // the move over; only the first puts the row back. Checked after the handover.
        release: () => {
            setTimeout(() => {
                if (drag.current !== null && !following.current) finish(false);
            }, 0);
        },
        pressIn: clearTextSelection,
        panHandlers: responder.panHandlers,
        rowLayout: index => event => {
            const { y, height } = event.nativeEvent.layout;
            // Not once the finger moves: then the rows move, and the places must stay put.
            if (!following.current) layouts.current[index] = { y, height };
        },
        rowMotion: index => ({
            transform: [{ translateY: offsetOf(index) }],
            // The held row above the others it passes.
            zIndex: draggedIndex === index ? 1 : 0,
        }),
    };
};
