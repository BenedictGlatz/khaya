import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { View } from 'react-native';

/** What a menu was opened from, in the window. */
export interface MenuAnchor {
    place: { x: number; y: number; width: number; height: number };
    /** False for the moment until the place is known. */
    isMeasured: boolean;
}

const UNKNOWN: MenuAnchor = { place: { x: 0, y: 0, width: 0, height: 0 }, isMeasured: false };

/** What {@link useMenuAnchor} gives. */
export interface MenuOpener {
    /** For the view the menu opens beside. */
    ref: RefObject<View | null>;
    /** Null while the menu is closed. */
    anchor: MenuAnchor | null;
    /** Opens the menu; `within` names a part of the view, from its own top left corner. */
    open: (within?: { y: number; height: number }) => void;
    close: () => void;
}

/**
 * Where a `PopupMenu` belongs: beside the view with the `ref`.
 * @returns See {@link MenuOpener}
 */
export const useMenuAnchor = (): MenuOpener => {
    const ref = useRef<View>(null);
    const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
    const open = useCallback((within?: { y: number; height: number }): void => {
        setAnchor(UNKNOWN);
        ref.current?.measureInWindow((x, y, width, height) => {
            // Closed again meanwhile, it stays closed.
            setAnchor(current => current && { place: { x, width, y: y + (within?.y ?? 0), height: within?.height ?? height }, isMeasured: true });
        });
    }, []);
    const close = useCallback((): void => setAnchor(null), []);
    return { ref, anchor, open, close };
};
