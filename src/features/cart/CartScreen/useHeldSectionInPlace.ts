import { useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/** What {@link useHeldSectionInPlace} hands the shopping list. */
export interface HeldSectionInPlace {
    /** For the list: follows how tall its content is. */
    onContentSizeChange: (width: number, height: number) => void;
    /** The least height of the list's content while a section is held, else undefined. */
    minContentHeight: number | undefined;
    /** Room to leave above the sections while one is held, else 0. */
    spaceAbove: number;
    /** Call when a section is picked up, before the list folds. */
    hold: (index: number) => void;
    /** For each section's header, after the drag's own layout handler. */
    rowLayout: (index: number) => (event: LayoutChangeEvent) => void;
}

/**
 * Keeps a section picked up in a scrolled shopping list under the finger (#268).
 * Picked up, the list folds to its headers: the sections around the held one
 * get shorter, so its header moves up, and the shorter list made the browser
 * scroll back. In a browser any change of the scroll position ends the drag,
 * so the list must not scroll at all: the content keeps its height while a
 * section is held, and room above the folded sections puts the held header
 * back where it was, under the finger.
 * @param dragging - Whether a section is held right now
 * @returns What the list and its headers take
 */
export const useHeldSectionInPlace = (dragging: boolean): HeldSectionInPlace => {
    // Where each header sits among the sections, and how tall the list's content is.
    const headerTops = useRef(new Map<number, number>());
    const contentHeight = useRef(0);
    // The held header and where it sat before the fold, until the fold has moved it.
    const held = useRef<{ index: number; top: number } | null>(null);
    const [heldHeight, setHeldHeight] = useState<number | null>(null);
    const [roomAbove, setRoomAbove] = useState(0);

    return {
        onContentSizeChange: (_width, height) => {
            contentHeight.current = height;
        },
        minContentHeight: dragging && heldHeight !== null ? heldHeight : undefined,
        spaceAbove: dragging ? roomAbove : 0,
        hold: index => {
            held.current = { index, top: headerTops.current.get(index) ?? 0 };
            setHeldHeight(contentHeight.current);
            setRoomAbove(0);
        },
        rowLayout: index => event => {
            const top = event.nativeEvent.layout.y;
            headerTops.current.set(index, top);
            const before = held.current;
            if (!dragging) {
                held.current = null;
                return;
            }
            if (!before || before.index !== index || top === before.top) return;
            held.current = null;
            setRoomAbove(Math.max(0, before.top - top));
        },
    };
};
