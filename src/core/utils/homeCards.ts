// Which cards Start shows and in which order (#257). Pure, so the settings and Start share it
// without the storage layer.

/** A card Start can show (#257). */
export type HomeCardKey = 'phase' | 'today' | 'weight' | 'water' | 'sauna' | 'stress' | 'caffeine' | 'activity' | 'training' | 'steps' | 'sleep';

/** Which cards Start shows, and in which order. */
export interface HomeCards {
    /** Every card, in the order Start shows them. */
    order: HomeCardKey[];
    /** The cards switched off. */
    hidden: HomeCardKey[];
    /** The cards shown as small tiles (#331); absent while every card is full. */
    compact?: HomeCardKey[];
}

/** The cards that also come as a small tile. The goal phase does not: its branch is the card. */
export const COMPACTABLE_HOME_CARDS: readonly HomeCardKey[] = ['today', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'];

/** Every card there is, in the order Start shows them at first. */
export const HOME_CARD_KEYS: readonly HomeCardKey[] = ['phase', 'today', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'];

/** Start's cards at first: all but the optional water, sauna (#433), stress (#317), caffeine (#332), activity (#401), training (#481), steps (#542) and sleep (#530) cards. */
export const DEFAULT_HOME_CARDS: Readonly<HomeCards> = { order: [...HOME_CARD_KEYS], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep'] };

const isHomeCardKey = (value: unknown): value is HomeCardKey =>
    typeof value === 'string' && (HOME_CARD_KEYS as readonly string[]).includes(value);

/**
 * Makes a stored card setting safe to use: unknown cards dropped, each card once, and cards added
 * since it was saved placed at the end, switched off if they are off at first.
 * @param stored - Whatever was stored, possibly nothing or from an older version
 * @param hadSaunaDays - Whether the water card offered sauna days before they got a card of their own
 *   (#433): that card then starts right after the water, shown the same way
 * @returns A complete card setting
 */
export const normalizeHomeCards = (stored: unknown, hadSaunaDays = false): HomeCards => {
    if (typeof stored !== 'object' || stored === null) return { order: [...DEFAULT_HOME_CARDS.order], hidden: [...DEFAULT_HOME_CARDS.hidden] };
    const { order, hidden, compact } = stored as { order?: unknown; hidden?: unknown; compact?: unknown };

    const knownOrder: HomeCardKey[] = [];
    for (const key of Array.isArray(order) ? order : []) {
        if (isHomeCardKey(key) && !knownOrder.includes(key)) knownOrder.push(key);
    }
    const knownHidden = (Array.isArray(hidden) ? hidden : []).filter(isHomeCardKey);
    const compactKeys: unknown[] = Array.isArray(compact) ? [...compact] : [];
    if (hadSaunaDays && !knownOrder.includes('sauna') && knownOrder.includes('water') && !knownHidden.includes('water')) {
        knownOrder.splice(knownOrder.indexOf('water') + 1, 0, 'sauna');
        if (compactKeys.includes('water')) compactKeys.push('sauna');
    }
    // A card the stored order does not know yet is new: it goes last, as it starts.
    for (const key of HOME_CARD_KEYS) {
        if (knownOrder.includes(key)) continue;
        knownOrder.push(key);
        if (DEFAULT_HOME_CARDS.hidden.includes(key) && !knownHidden.includes(key)) knownHidden.push(key);
    }
    const knownCompact = COMPACTABLE_HOME_CARDS.filter(key => compactKeys.includes(key));
    return {
        order: knownOrder,
        hidden: knownOrder.filter(key => knownHidden.includes(key)),
        ...(knownCompact.length > 0 ? { compact: knownCompact } : {}),
    };
};

/**
 * The rows Start lays its cards out in (#331): a full card has a row of its own, two small
 * tiles that follow each other share one. A single tile takes the whole width.
 * @param cards - The card setting
 * @returns The shown cards, row by row
 */
export const homeCardRows = (cards: Readonly<HomeCards>): HomeCardKey[][] => {
    const isCompact = (key: HomeCardKey): boolean => cards.compact?.includes(key) ?? false;
    const rows: HomeCardKey[][] = [];
    for (const key of cards.order) {
        if (cards.hidden.includes(key)) continue;
        const lastRow = rows[rows.length - 1];
        const neighbour = lastRow?.length === 1 ? lastRow[0] : undefined;
        if (lastRow && neighbour && isCompact(neighbour) && isCompact(key)) lastRow.push(key);
        else rows.push([key]);
    }
    return rows;
};
