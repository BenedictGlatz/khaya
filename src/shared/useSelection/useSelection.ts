import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';

/** What {@link useSelection} returns: the chosen ids and the ways to change them. */
export interface Selection {
    /** True while at least one item is chosen: the list shows its checkboxes. */
    selecting: boolean;
    /** The ids of the chosen items. */
    selectedIds: ReadonlySet<number>;
    /** How many items are chosen. */
    count: number;
    /** Whether the item with this id is chosen. */
    isSelected: (id: number) => boolean;
    /** Chooses the item if it is not chosen yet, otherwise lets it go. */
    toggle: (id: number) => void;
    /** Chooses every item with one of these ids, keeping those already chosen. */
    selectAll: (ids: readonly number[]) => void;
    /** Lets every item go, which ends the selection. */
    clear: () => void;
}

/**
 * Several list items chosen at once, as a long press starts it in a list: the
 * first long-pressed item is chosen, further taps choose or let go of items, and
 * the selection ends when none is chosen any more. Android's back button ends it
 * too, instead of leaving the screen.
 * @returns The selection and the ways to change it
 */
export const useSelection = (): Selection => {
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(new Set());
    const selecting = selectedIds.size > 0;

    const toggle = useCallback((id: number): void => {
        setSelectedIds(current => {
            const next = new Set(current);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, []);

    const selectAll = useCallback((ids: readonly number[]): void => {
        setSelectedIds(current => new Set([...current, ...ids]));
    }, []);

    const clear = useCallback((): void => setSelectedIds(new Set()), []);

    // While choosing, Android's back button ends the selection and is used up.
    useEffect(() => {
        if (!selecting) return undefined;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            clear();
            return true;
        });
        return () => subscription.remove();
    }, [selecting, clear]);

    return {
        selecting,
        selectedIds,
        count: selectedIds.size,
        isSelected: (id: number) => selectedIds.has(id),
        toggle,
        selectAll,
        clear,
    };
};
