/**
 * The arithmetic of moving a store section, free of storage: sections are
 * numbered 1, 2, 3, … and shown in that order, so moving one renumbers the
 * sections between its old and its new place. Storage then applies the same
 * renumbering to the ingredients filed under them.
 */
import type { SectionNames } from '../types';

/** The result of moving a section. */
export interface SectionMove {
    /** The section names under their new numbers. */
    names: SectionNames;
    /** Old number → new number, for every section whose number changed. */
    renumbered: Map<string, string>;
}

/**
 * Moves one section to another place in the order and numbers all sections
 * 1, 2, 3, … in their new order.
 * @param names - The section names, keyed by number
 * @param fromKey - The number of the section to move
 * @param toIndex - Its new place, counted from 0
 * @returns The renumbered names and which numbers changed
 */
export const moveSectionKey = (names: SectionNames, fromKey: string, toIndex: number): SectionMove => {
    const order = Object.keys(names).sort((a, b) => Number(a) - Number(b));
    const fromIndex = order.indexOf(fromKey);
    if (fromIndex !== -1) {
        order.splice(fromIndex, 1);
        const target = Math.max(0, Math.min(order.length, toIndex));
        order.splice(target, 0, fromKey);
    }

    const movedNames: SectionNames = {};
    const renumbered = new Map<string, string>();
    order.forEach((oldKey, index) => {
        const newKey = String(index + 1);
        movedNames[newKey] = names[oldKey] ?? '';
        if (newKey !== oldKey) renumbered.set(oldKey, newKey);
    });
    return { names: movedNames, renumbered };
};
