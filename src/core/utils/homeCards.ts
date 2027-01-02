// Which cards Start shows and in which order (#257). Pure, so the settings and Start share it
// without the storage layer.

/** A card Start can show (#257). */
export type HomeCardKey = 'phase' | 'today' | 'water' | 'sauna' | 'stress' | 'caffeine' | 'activity' | 'training' | 'steps' | 'sleep' | 'heart' | 'contacts' | 'sunscreen' | 'alcohol' | 'smoking' | 'tree';

/** Which cards Start shows, and in which order. */
export interface HomeCards {
    /** Every card, in the order Start shows them: the main ones, the active ones, the passive ones, each group as the user sorted it. */
    order: HomeCardKey[];
    /** The cards switched off. */
    hidden: HomeCardKey[];
    /** The cards shown as small tiles (#331); absent while every card is full. */
    compact?: HomeCardKey[];
    /** Which cards of {@link TRACKING_CHOICE_CARDS} the user fills in (#565). The others of them tick themselves off. */
    active: HomeCardKey[];
}

/** The main cards (ADR 0089): what the other tabs are about, and the tree. They stand above all others and have no choice between active and passive. */
export const MAIN_HOME_CARDS: readonly HomeCardKey[] = ['tree', 'phase', 'today', 'training'];

/**
 * The cards with a choice between active and passive (#565). The rest, but for {@link MAIN_HOME_CARDS}, have nothing
 * to tick off: the activity follows the profile, and the heart and the caffeine only show something.
 */
export const TRACKING_CHOICE_CARDS: readonly HomeCardKey[] = ['water', 'sauna', 'stress', 'steps', 'sleep', 'contacts', 'sunscreen', 'alcohol', 'smoking'];

/** One of {@link TRACKING_CHOICE_CARDS}. */
export type TrackingChoiceCard = Extract<HomeCardKey, 'water' | 'sauna' | 'stress' | 'steps' | 'sleep' | 'contacts' | 'sunscreen' | 'alcohol' | 'smoking'>;

/**
 * Whether Start shows a card as a part of the one that holds everything that goes by itself (#612), and so in no size of its own.
 * @param cards - The card setting
 * @param card - The card
 * @returns True for a passive card with a choice
 */
export const isInPassiveCard = (cards: Readonly<Pick<HomeCards, 'active'>>, card: HomeCardKey): card is TrackingChoiceCard =>
    TRACKING_CHOICE_CARDS.includes(card) && !cards.active.includes(card);

/** How big Start shows a card. */
export type HomeCardSize = 'off' | 'compact' | 'full';

/** The groups of cards, in the order Start shows them (#565, ADR 0089). */
export const HOME_CARD_GROUPS = ['main', 'active', 'passive'] as const;

/** One of {@link HOME_CARD_GROUPS}. */
export type HomeCardGroup = (typeof HOME_CARD_GROUPS)[number];

/** The groups a card with a choice can be in. */
export type TrackingGroup = Exclude<HomeCardGroup, 'main'>;

/** What older settings say about cards that are not in the card setting itself. */
export interface EarlierCardSettings {
    /** Whether the water card offered sauna days before they got a card of their own (#433). */
    hadSaunaDays?: boolean;
    /** Whether there are weekly sauna days, which tick themselves off (#399). */
    hasSaunaWeekdays?: boolean;
    /** Whether the water card only showed how much to drink (#527). */
    waterOnlyShown?: boolean;
}

/** The cards that also come as a small tile. The goal phase does not: its curve is the card. */
export const COMPACTABLE_HOME_CARDS: readonly HomeCardKey[] = ['tree', 'today', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'training', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'];

/** Every card there is, in the order Start shows them at first. */
export const HOME_CARD_KEYS: readonly HomeCardKey[] = ['tree', 'phase', 'today', 'training', 'water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'];

/** Start's cards at first: all but the optional water, sauna (#433), stress (#317), caffeine (#332), activity (#401), steps (#542), sleep (#530), heart (#556), contacts, sunscreen (#557), alcohol and smoking (#568) cards. */
export const DEFAULT_HOME_CARDS: Readonly<HomeCards> = { order: [...HOME_CARD_KEYS], hidden: ['water', 'sauna', 'stress', 'caffeine', 'activity', 'steps', 'sleep', 'heart', 'contacts', 'sunscreen', 'alcohol', 'smoking'], compact: ['training'], active: [] };

// The weight had a card of its own until it moved into that of the goal phase (#611, ADR 0091).
const FORMER_WEIGHT_CARD = 'weight';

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
 * The group a card belongs to (#565, ADR 0089).
 * @param cards - The card setting
 * @param card - The card
 * @returns Whether it is a main card, one the user fills in, or one that goes by itself
 */
export const homeCardGroup = (cards: Readonly<Pick<HomeCards, 'active'>>, card: HomeCardKey): HomeCardGroup => {
    if (MAIN_HOME_CARDS.includes(card)) return 'main';
    return cards.active.includes(card) ? 'active' : 'passive';
};

// Whoever kept the weight on Start without the goal phase still finds it there: the card of both comes back. A setting stored
// since then no longer names the weight, so the card can be switched off for good.
const isPhaseNeededForWeight = (order: unknown, hidden: unknown): boolean =>
    Array.isArray(order) && order.includes(FORMER_WEIGHT_CARD) && !(Array.isArray(hidden) && hidden.includes(FORMER_WEIGHT_CARD));

// Group after group, each in the order the user gave it.
const sortedByGroup = (order: readonly HomeCardKey[], active: readonly HomeCardKey[]): HomeCardKey[] =>
    HOME_CARD_GROUPS.flatMap((group): HomeCardKey[] => order.filter(key => homeCardGroup({ active: [...active] }, key) === group));

/**
 * Makes a stored card setting safe to use: unknown cards dropped, each card once, the groups one after the other, and cards
 * added since it was saved placed at the end of theirs (the tree at the top), switched off if they are off at first. The former
 * card of the weight is dropped; whoever showed it gets the goal phase, which holds the weight now.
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
    const showsPhase = isPhaseNeededForWeight(order, hidden);
    const knownHidden = (Array.isArray(hidden) ? hidden : []).filter(isHomeCardKey).filter(key => key !== 'phase' || !showsPhase);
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
    const comingBack = knownHidden.filter(key => knownActive.includes(key));
    const knownCompact = COMPACTABLE_HOME_CARDS.filter(key => compactKeys.includes(key) || comingBack.includes(key));
    const sorted = sortedByGroup(knownOrder, knownActive);
    return {
        order: sorted,
        hidden: sorted.filter(key => knownHidden.includes(key) && !comingBack.includes(key)),
        ...(knownCompact.length > 0 ? { compact: knownCompact } : {}),
        active: knownActive,
    };
};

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
 * The sizes a card can be switched between. An active card is always on Start. Inside the card that goes by itself nothing has
 * a size of its own (#612): it is there, which is called full, or not.
 * @param cards - The card setting
 * @param card - The card
 * @returns The sizes, smallest first
 */
export const homeCardSizes = (cards: Readonly<Pick<HomeCards, 'active'>>, card: HomeCardKey): HomeCardSize[] => {
    if (isInPassiveCard(cards, card)) return ['off', 'full'];
    const sizes: HomeCardSize[] = COMPACTABLE_HOME_CARDS.includes(card) ? ['compact', 'full'] : ['full'];
    return homeCardGroup(cards, card) === 'active' ? sizes : ['off', ...sizes];
};

/**
 * Which of {@link homeCardSizes} a card has.
 * @param cards - The card setting
 * @param card - The card
 * @returns The size as the switch shows it
 */
export const chosenHomeCardSize = (cards: Readonly<HomeCards>, card: HomeCardKey): HomeCardSize => {
    const size = homeCardSize(cards, card);
    return size === 'compact' && isInPassiveCard(cards, card) ? 'full' : size;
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
    // Without a size of its own now, it will be small once it becomes active.
    const isCompact = size === 'compact' || isInPassiveCard(cards, card);
    return { ...cards, hidden, compact: isCompact ? [...compact, card] : compact };
};

/**
 * Puts a card into the other group (#565), and so among its cards on Start. One that was switched off comes back small when it
 * becomes active, since an active card is always shown.
 * @param cards - The card setting
 * @param card - One of {@link TRACKING_CHOICE_CARDS}
 * @param group - Its new group
 * @returns The changed setting
 */
export const withHomeCardGroup = (cards: Readonly<HomeCards>, card: HomeCardKey, group: TrackingGroup): HomeCards => {
    const others = cards.active.filter(key => key !== card);
    if (group === 'passive') return { ...cards, order: sortedByGroup(cards.order, others), active: others };
    const shown = homeCardSize(cards, card) === 'off' ? withHomeCardSize(cards, card, 'compact') : cards;
    const active = [...others, card];
    return { ...shown, order: sortedByGroup(cards.order, active), active };
};

/**
 * Moves a card within its group.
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
 * The card next to one on Start within its group; cards switched off are passed over.
 * @param cards - The card setting
 * @param card - The card
 * @param step - -1 for the one before, 1 for the one after
 * @returns The neighbour, or null at the end of the group or for a card switched off
 */
export const neighbourOnStart = (cards: Readonly<HomeCards>, card: HomeCardKey, step: -1 | 1): HomeCardKey | null => {
    const group = homeCardGroup(cards, card);
    const shown = cards.order.filter(key => !cards.hidden.includes(key) && homeCardGroup(cards, key) === group);
    const index = shown.indexOf(card);
    return index < 0 ? null : shown[index + step] ?? null;
};

/**
 * Moves a card past its neighbour on Start.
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
