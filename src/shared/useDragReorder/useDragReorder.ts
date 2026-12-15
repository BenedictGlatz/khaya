import { useRef, useState } from 'react';
import { PanResponder } from 'react-native';
import type { GestureResponderHandlers, LayoutChangeEvent } from 'react-native';
import { dragOrder, nearestPlace } from './dragOrder';

/** What {@link useDragReorder} hands the list. */
export interface DragReorder {
    /** The row being dragged, as its index in the list it was given, or null. */
    draggedIndex: number | null;
    /** The rows' indexes in the order to show them: the list's own order, or the order mid-drag. */
    order: number[];
    /** Starts dragging a row; call it from the row's long press. */
    start: (index: number) => void;
    /** Ends a drag without moving anything. */
    cancel: () => void;
    /** Call from the row's onPressOut: a finger lifted without moving ends the drag. */
    release: () => void;
    /** Spread on the view around the rows: it follows the finger while a row is dragged. */
    panHandlers: GestureResponderHandlers;
    /** The onLayout of a row, by its index in the list. */
    rowLayout: (index: number) => (event: LayoutChangeEvent) => void;
}

/**
 * Reordering a list by dragging: a long press picks a row up, moving the
 * finger up or down slides it past its neighbours, and letting go reports the
 * move once. Rows should be about the same height: each place in the list is
 * where a row was when the finger began to move, so a list may change its look
 * after the long press (the shopping list folds its sections up) before that.
 * @param count - How many rows the list has
 * @param onMove - Called on letting go with the row's index and its new place, when it moved
 * @returns The order to show, the dragged row and the handlers
 */
export const useDragReorder = (count: number, onMove: (fromIndex: number, toIndex: number) => void): DragReorder => {
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [place, setPlace] = useState(0);

    // Refs for the responder below, which is created once.
    const layouts = useRef<{ y: number; height: number }[]>([]);
    const drag = useRef<{ index: number; startPlace: number; place: number; centers: number[] } | null>(null);
    // Whether the finger has moved since the long press, so this view follows it.
    const following = useRef(false);
    const onMoveRef = useRef(onMove);
    onMoveRef.current = onMove;

    const finish = (report: boolean): void => {
        const current = drag.current;
        drag.current = null;
        following.current = false;
        setDraggedIndex(null);
        if (report && current && current.place !== current.startPlace) onMoveRef.current(current.index, current.place);
    };

    const start = (index: number): void => {
        drag.current = { index, startPlace: index, place: index, centers: [] };
        setPlace(index);
        setDraggedIndex(index);
    };

    // The rows' centres when the finger begins to move are the places the row can be dropped at.
    const measurePlaces = (): number[] => {
        const centers = [];
        for (let row = 0; row < count; row++) {
            const layout = layouts.current[row];
            centers.push(layout ? layout.y + layout.height / 2 : 0);
        }
        return centers;
    };
    const measurePlacesRef = useRef(measurePlaces);
    measurePlacesRef.current = measurePlaces;

    const responder = useRef(PanResponder.create({
        // Takes the move from the pressed row once a row is picked up, and keeps it.
        onMoveShouldSetPanResponderCapture: () => drag.current !== null,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
            following.current = true;
            if (drag.current) drag.current.centers = measurePlacesRef.current();
        },
        onPanResponderMove: (_event, gesture) => {
            const current = drag.current;
            if (!current) return;
            const nearest = nearestPlace(current.centers, current.startPlace, gesture.dy);
            if (nearest !== current.place) {
                current.place = nearest;
                setPlace(nearest);
            }
        },
        onPanResponderRelease: () => finish(true),
        onPanResponderTerminate: () => finish(false),
    })).current;

    return {
        draggedIndex,
        order: dragOrder(count, draggedIndex, place),
        start,
        cancel: () => finish(false),
        // The pressed row lets go both when the finger lifts and when this view takes
        // the move over; only the first ends the drag. Checked after the handover.
        release: () => {
            setTimeout(() => {
                if (drag.current !== null && !following.current) finish(false);
            }, 0);
        },
        panHandlers: responder.panHandlers,
        rowLayout: index => event => {
            const { y, height } = event.nativeEvent.layout;
            // Not once the finger moves: then the rows move, and the places must stay put.
            if (!following.current) layouts.current[index] = { y, height };
        },
    };
};
