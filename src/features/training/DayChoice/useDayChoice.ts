import { useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { choiceOffset } from './choiceOutline';

/** What of a scrolled page is in sight. */
export interface PageView {
    /** How far it is scrolled, how high it is, and how much of that its footer covers. */
    scrolled: number;
    height: number;
    footer: number;
}

/** The day whose choice is open. */
export interface OpenChoice<Id> {
    id: Id;
    /** How far it reaches up beside its key, see `choiceOffset`. */
    offset: number;
}

/**
 * Which day of a schedule has its choice open. One at a time; the key of another day moves it there.
 * @param isInFront - False while the page only lies beside the one shown: then it is closed
 * @returns The open day, what opens and closes it, and where to note what is in sight of the page
 */
export const useDayChoice = <Id extends string>(isInFront: boolean): {
    open: OpenChoice<Id> | null;
    openAt: (id: Id, y: number, height: number) => void;
    /** The same day under another name, as when its first training is taken off. */
    rename: (id: Id) => void;
    close: () => void;
    view: MutableRefObject<PageView | null>;
} => {
    const [open, setOpen] = useState<OpenChoice<Id> | null>(null);
    const view = useRef<PageView | null>(null);
    if (!isInFront && open) setOpen(null);
    return {
        open,
        openAt: (id, y, height) => {
            const seen = view.current;
            setOpen({ id, offset: choiceOffset(y, height, seen && { top: seen.scrolled, bottom: seen.scrolled + seen.height - seen.footer }) });
        },
        rename: id => setOpen(before => before && { ...before, id }),
        close: () => setOpen(null),
        view,
    };
};
