import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';

/** How many of some items are chosen: none, some, or all (the tri-state of an "All" checkbox). */
export type SelectionState = 'none' | 'some' | 'all';

/** What {@link useSelection} returns: the chosen ids and the ways to change them. */
export interface Selection {
    /** True while choosing: the list shows its checkboxes, even with nothing chosen. */
    selecting: boolean;
    /** The ids of the chosen items. */
    selectedIds: ReadonlySet<number>;
    /** How many items are chosen. */
    count: number;
    /** Whether the item with this id is chosen. */
    isSelected: (id: number) => boolean;
    /** Chooses the item if it is not chosen yet, otherwise lets it go; starts choosing. */
    toggle: (id: number) => void;
    /** Chooses every item with one of these ids, keeping those already chosen. */
    selectAll: (ids: readonly number[]) => void;
    /** Lets all these items go when all are chosen, otherwise chooses all of them. */
    toggleAll: (ids: readonly number[]) => void;
    /** How many of these items are chosen. */
    stateOf: (ids: readonly number[]) => SelectionState;
    /** Lets every item go and ends choosing. */
    clear: () => void;
}

/**
 * Several list items chosen at once, as a long press starts it in a list: the
 * first long-pressed item is chosen, further taps choose or let go of items.
 * Choosing stays on with nothing chosen, as in the iPhone's Mail and Files, so
 * "All" can be switched off and on again; the list's cross ends it, and so does
 * Android's back button, instead of leaving the screen.
 * @returns The selection and the ways to change it
 */
export const useSelection = (): Selection => {
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(new Set());
    const [selecting, setSelecting] = useState(false);

    const toggle = useCallback((id: number): void => {
        setSelecting(true);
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
        setSelecting(true);
        setSelectedIds(current => new Set([...current, ...ids]));
    }, []);

    const toggleAll = useCallback((ids: readonly number[]): void => {
        setSelecting(true);
        setSelectedIds(current => {
            const allChosen = ids.length > 0 && ids.every(id => current.has(id));
            const next = new Set(current);
            for (const id of ids) {
                if (allChosen) next.delete(id);
                else next.add(id);
            }
            return next;
        });
    }, []);

    const clear = useCallback((): void => {
        setSelecting(false);
        setSelectedIds(new Set());
    }, []);

    // While choosing, Android's back button ends the selection and is used up.
    useEffect(() => {
        if (!selecting) return undefined;
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            clear();
            return true;
        });
        return () => subscription.remove();
    }, [selecting, clear]);

    const stateOf = (ids: readonly number[]): SelectionState => {
        let chosen = 0;
        for (const id of ids) {
            if (selectedIds.has(id)) chosen += 1;
        }
        if (chosen === 0) return 'none';
        return chosen === ids.length ? 'all' : 'some';
    };

    return {
        selecting,
        selectedIds,
        count: selectedIds.size,
        isSelected: (id: number) => selectedIds.has(id),
        toggle,
        selectAll,
        toggleAll,
        stateOf,
        clear,
    };
};
