// Which cards Start shows and in which order (#257). Pure, so the settings and Start share it
// without the storage layer.

/** A card Start can show (#257). */
export type HomeCardKey = 'phase' | 'today' | 'weight' | 'water' | 'sauna' | 'stress' | 'caffeine' | 'activity' | 'training' | 'steps' | 'sleep' | 'heart' | 'contacts' | 'sunscreen' | 'alcohol' | 'smoking' | 'tree';

/** Which cards Start shows, and in which order. */
export interface HomeCards {
    /** Every card, in the order Start shows them. */
    order: HomeCardKey[];
    /** The cards switched off. */
    hidden: HomeCardKey[];
    /** The cards shown as small tiles (#331); absent while every card is full. */
    compact?: HomeCardKey[];
    /** Which cards of {@link TRACKING_CHOICE_CARDS} the user fills in (#565). The others of them tick themselves off. */
    active: HomeCardKey[];
}

/** The cards that are always filled in by the user and always shown (#565). */
export const ALWAYS_ACTIVE_HOME_CARDS: readonly HomeCardKey[] = ['today', 'training'];

/**
 * The cards with a choice between active and passive (#565). The rest, but for {@link ALWAYS_ACTIVE_HOME_CARDS}, have nothing
 * to tick off: the activity follows the profile, the tree the points, and the phase, the weight, the heart and the caffeine only show something.
 */
export const TRACKING_CHOICE_CARDS: readonly HomeCardKey[] = ['water', 'sauna', 'stress', 'steps', 'sleep', 'contacts', 'sunscreen', 'alcohol', 'smoking'];

/** How big Start shows a card. */
export type HomeCardSize = 'off' | 'compact' | 'full';

/** The two groups of cards in the settings (#565). */
export type HomeCardGroup = 'active' | 'passive';

/** What older settings say about cards that are not in the card setting itself. */
export interface EarlierCardSettings {
    /** Whether the water card offered sauna days before they got a card of their own (#433). */
    hadSaunaDays?: boolean;
    /** Whether there are weekly sauna days, which tick themselves off (#399). */
    hasSaunaWeekdays?: boolean;
    /** Whether the water card only showed how much to drink (#527). */
    waterOnlyShown?: boolean;
}

/** The cards that also come as a small tile. The goal phase does not: its branch is the card. */
export const COMPACTABLE_HOME_CARDS: readonly HomeCardKey[] = ['tree', 'today', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'];

/** Every card there is, in the order Start shows them at first. */
export const HOME_CARD_KEYS: readonly HomeCardKey[] = ['tree', 'phase', 'today', 'weight', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'];

/** Start's cards at first: all but the optional water, sauna (#433), stress (#317), caffeine (#332), activity (#401), steps (#542), sleep (#530), heart (#556), contacts, sunscreen (#557), alcohol and smoking (#568) cards. */
export const DEFAULT_HOME_CARDS: Readonly<HomeCards> = { order: [...HOME_CARD_KEYS], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], compact: ['training'], active: [] };

const isHomeCardKey = (value: unknown): value is HomeCardKey =>
    typeof value === 'string' && (HOME_CARD_KEYS as readonly string[]).includes(value);

// Settings from before #565 say nothing about active or passive. Each shown card goes on as it worked until then: glasses,
// steps, nights and saunas were filled in, while the stress and the weekly sauna days came by themselves.
const activeAsBefore = (shown: readonly HomeCardKey[], earlier: EarlierCardSettings): HomeCardKey[] =>
    shown.filter(key => {
        if (key === 'water') return !earlier.waterOnlyShown;
        if (key === 'sauna') return !earlier.hasSaunaWeekdays;
        return key === 'steps' || key === 'sleep';
    });

/**
 * Makes a stored card setting safe to use: unknown cards dropped, each card once, and cards added
 * since it was saved placed at the end (the tree at the top), switched off if they are off at first.
 * @param stored - Whatever was stored, possibly nothing or from an older version
 * @param earlier - What older settings say; whoever had sauna days on the water card gets the sauna card right after it, shown the same way
 * @returns A complete card setting
 */
export const normalizeHomeCards = (stored: unknown, earlier: EarlierCardSettings = {}): HomeCards => {
    if (typeof stored !== 'object' || stored === null) return { order: [...DEFAULT_HOME_CARDS.order], hidden: [...DEFAULT_HOME_CARDS.hidden], compact: [...DEFAULT_HOME_CARDS.compact ?? []], active: [] };
    const { order, hidden, compact, active } = stored as { order?: unknown; hidden?: unknown; compact?: unknown; active?: unknown };

    const knownOrder: HomeCardKey[] = [];
    for (const key of Array.isArray(order) ? order : []) {
        if (isHomeCardKey(key) && !knownOrder.includes(key)) knownOrder.push(key);
    }
    const knownHidden = (Array.isArray(hidden) ? hidden : []).filter(isHomeCardKey);
    const compactKeys: unknown[] = Array.isArray(compact) ? [...compact] : [];
    if (earlier.hadSaunaDays && !knownOrder.includes('sauna') && knownOrder.includes('water') && !knownHidden.includes('water')) {
        knownOrder.splice(knownOrder.indexOf('water') + 1, 0, 'sauna');
        if (compactKeys.includes('water')) compactKeys.push('sauna');
    }
    for (const key of HOME_CARD_KEYS) {
        if (knownOrder.includes(key)) continue;
        // A card the stored order does not know yet is new: it goes last, as it starts. Only the tree goes to the top, as
        // everything else makes it grow (#563).
        if (key === 'tree') knownOrder.unshift(key);
        else knownOrder.push(key);
        if (DEFAULT_HOME_CARDS.hidden.includes(key) && !knownHidden.includes(key)) knownHidden.push(key);
        if (DEFAULT_HOME_CARDS.compact?.includes(key)) compactKeys.push(key);
    }
    const shown = knownOrder.filter(key => !knownHidden.includes(key));
    const knownActive = TRACKING_CHOICE_CARDS.filter(key => (Array.isArray(active) ? active : activeAsBefore(shown, earlier)).includes(key));
    // An active card is always shown. One switched off before comes back small.
    const comingBack = knownHidden.filter(key => knownActive.includes(key) || ALWAYS_ACTIVE_HOME_CARDS.includes(key));
    const knownCompact = COMPACTABLE_HOME_CARDS.filter(key => compactKeys.includes(key) || comingBack.includes(key));
    return {
        order: knownOrder,
        hidden: knownOrder.filter(key => knownHidden.includes(key) && !comingBack.includes(key)),
        ...(knownCompact.length > 0 ? { compact: knownCompact } : {}),
        active: knownActive,
    };
};

/**
 * The group a card belongs to in the settings (#565).
 * @param cards - The card setting
 * @param card - The card
 * @returns Whether the user fills it in, or it goes by itself
 */
export const homeCardGroup = (cards: Readonly<Pick<HomeCards, 'active'>>, card: HomeCardKey): HomeCardGroup =>
    (ALWAYS_ACTIVE_HOME_CARDS.includes(card) || cards.active.includes(card) ? 'active' : 'passive');

/**
 * How big Start shows a card.
 * @param cards - The card setting
 * @param card - The card
 * @returns Its size, or that it is off
 */
export const homeCardSize = (cards: Readonly<HomeCards>, card: HomeCardKey): HomeCardSize => {
    if (cards.hidden.includes(card)) return 'off';
    return cards.compact?.includes(card) ? 'compact' : 'full';
};

/**
 * Shows a card in another size, or not at all.
 * @param cards - The card setting
 * @param card - The card
 * @param size - Its new size; a card switched off keeps its last one for when it comes back
 * @returns The changed setting
 */
export const withHomeCardSize = (cards: Readonly<HomeCards>, card: HomeCardKey, size: HomeCardSize): HomeCards => {
    const hidden = cards.hidden.filter(key => key !== card);
    if (size === 'off') return { ...cards, hidden: [...hidden, card] };
    const compact = (cards.compact ?? []).filter(key => key !== card);
    return { ...cards, hidden, compact: size === 'compact' ? [...compact, card] : compact };
};

/**
 * Puts a card into the other group (#565). Its place on Start stays; one that was switched off comes back small when it
 * becomes active, since an active card is always shown.
 * @param cards - The card setting
 * @param card - One of {@link TRACKING_CHOICE_CARDS}
 * @param group - Its new group
 * @returns The changed setting
 */
export const withHomeCardGroup = (cards: Readonly<HomeCards>, card: HomeCardKey, group: HomeCardGroup): HomeCards => {
    const others = cards.active.filter(key => key !== card);
    if (group === 'passive') return { ...cards, active: others };
    const shown = homeCardSize(cards, card) === 'off' ? withHomeCardSize(cards, card, 'compact') : cards;
    return { ...shown, active: [...others, card] };
};

/** What a card does for the user, size aside (#566): a card without a choice is `passive` once it is on. */
export type HomeCardUse = 'off' | HomeCardGroup;

/**
 * Whether a card is off, passive or active.
 * @param cards - The card setting
 * @param card - The card
 * @returns Its use
 */
export const homeCardUse = (cards: Readonly<HomeCards>, card: HomeCardKey): HomeCardUse =>
    (homeCardSize(cards, card) === 'off' ? 'off' : homeCardGroup(cards, card));

/**
 * Turns a card off, or on as passive or active. One that was off comes back small, one that is on keeps its size.
 * @param cards - The card setting
 * @param card - A card that can be switched off
 * @param use - Its new use
 * @returns The changed setting
 */
export const withHomeCardUse = (cards: Readonly<HomeCards>, card: HomeCardKey, use: HomeCardUse): HomeCards => {
    // An active card cannot be off, so it becomes passive first.
    if (use === 'off') return withHomeCardSize(withHomeCardGroup(cards, card, 'passive'), card, 'off');
    const shown = homeCardSize(cards, card) === 'off' ? withHomeCardSize(cards, card, 'compact') : cards;
    return withHomeCardGroup(shown, card, use);
};

/**
 * Moves a card within its group in the settings. Start mixes both groups, so there it goes right next to the card it was dropped at.
 * @param cards - The card setting
 * @param card - The card moved
 * @param place - Its new place among the cards of its group
 * @returns The changed setting, the same when it does not move
 */
export const movedInGroup = (cards: Readonly<HomeCards>, card: HomeCardKey, place: number): HomeCards => {
    const group = homeCardGroup(cards, card);
    const members = cards.order.filter(key => homeCardGroup(cards, key) === group);
    const from = members.indexOf(card);
    const target = members[place];
    if (target === undefined || from === place) return { ...cards };
    const order = cards.order.filter(key => key !== card);
    order.splice(order.indexOf(target) + (place > from ? 1 : 0), 0, card);
    return { ...cards, order };
};

/**
 * The card next to one on Start, across both groups; cards switched off are passed over.
 * @param cards - The card setting
 * @param card - The card
 * @param step - -1 for the one before, 1 for the one after
 * @returns The neighbour, or null at the end or for a card switched off
 */
export const neighbourOnStart = (cards: Readonly<HomeCards>, card: HomeCardKey, step: -1 | 1): HomeCardKey | null => {
    const shown = cards.order.filter(key => !cards.hidden.includes(key));
    const index = shown.indexOf(card);
    return index < 0 ? null : shown[index + step] ?? null;
};

/**
 * Moves a card past its neighbour on Start, whichever group that one is in.
 * @param cards - The card setting
 * @param card - The card
 * @param step - -1 to move it up, 1 down
 * @returns The changed setting, the same when there is no neighbour
 */
export const movedOnStart = (cards: Readonly<HomeCards>, card: HomeCardKey, step: -1 | 1): HomeCards => {
    const neighbour = neighbourOnStart(cards, card, step);
    if (!neighbour) return { ...cards };
    const order = cards.order.filter(key => key !== card);
    order.splice(order.indexOf(neighbour) + (step > 0 ? 1 : 0), 0, card);
    return { ...cards, order };
};

/**
 * The rows Start lays its cards out in (#331): a full card has a row of its own, two small
 * tiles that follow each other share one. A single tile takes the whole width.
 * @param cards - The card setting
 * @returns The shown cards, row by row
 */
export const homeCardRows = (cards: Readonly<Omit<HomeCards, 'active'>>): HomeCardKey[][] => {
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
