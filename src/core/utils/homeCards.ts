// Which cards Start shows and in which order (#257). Pure, so the settings and Start share it
// without the storage layer.

/** A card Start can show (#257). */
export type HomeCardKey = 'phase' | 'today' | 'weight' | 'water' | 'stress';

/** Which cards Start shows, and in which order. */
export interface HomeCards {
    /** Every card, in the order Start shows them. */
    order: HomeCardKey[];
    /** The cards switched off. */
    hidden: HomeCardKey[];
}

/** Every card there is, in the order Start shows them at first. */
export const HOME_CARD_KEYS: readonly HomeCardKey[] = ['phase', 'today', 'weight', 'water', 'stress'];

/** Start's cards at first: all but the optional water and stress cards (#317). */
export const DEFAULT_HOME_CARDS: Readonly<HomeCards> = { order: [...HOME_CARD_KEYS], hidden: ['water', 'stress'] };

const isHomeCardKey = (value: unknown): value is HomeCardKey =>
    typeof value === 'string' && (HOME_CARD_KEYS as readonly string[]).includes(value);

/**
 * Makes a stored card setting safe to use: unknown cards dropped, each card once, and cards added
 * since it was saved placed at the end, switched off if they are off at first.
 * @param stored - Whatever was stored, possibly nothing or from an older version
 * @returns A complete card setting
 */
export const normalizeHomeCards = (stored: unknown): HomeCards => {
    if (typeof stored !== 'object' || stored === null) return { order: [...DEFAULT_HOME_CARDS.order], hidden: [...DEFAULT_HOME_CARDS.hidden] };
    const { order, hidden } = stored as { order?: unknown; hidden?: unknown };

    const knownOrder: HomeCardKey[] = [];
    for (const key of Array.isArray(order) ? order : []) {
        if (isHomeCardKey(key) && !knownOrder.includes(key)) knownOrder.push(key);
    }
    const knownHidden = (Array.isArray(hidden) ? hidden : []).filter(isHomeCardKey);
    // A card the stored order does not know yet is new: it goes last, as it starts.
    for (const key of HOME_CARD_KEYS) {
        if (knownOrder.includes(key)) continue;
        knownOrder.push(key);
        if (DEFAULT_HOME_CARDS.hidden.includes(key) && !knownHidden.includes(key)) knownHidden.push(key);
    }
    return { order: knownOrder, hidden: knownOrder.filter(key => knownHidden.includes(key)) };
};
