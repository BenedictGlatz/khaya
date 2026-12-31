// The cards that are one tick a day (#557, #565, #568): time with friends or family, sunscreen, and a smoke-free day. Pure,
// so Start, the MCP server and the score read a day alike.

/** A card that is one tick a day. */
export type TickCardKey = 'contacts' | 'sunscreen' | 'smoking';

/** The field of a day's tracking data that holds a card's tick: true or false once the user said so. */
export const TICK_FIELDS: Readonly<Record<TickCardKey, string>> = { contacts: 'contacts', sunscreen: 'sunscreen', smoking: 'smokeFree' };

/**
 * How a card stands on a day: `open` waits for the user, `done` was ticked by them, `assumed` ticked itself off as a passive
 * card, `missed` is a no the user gave.
 */
export type TickState = 'open' | 'done' | 'assumed' | 'missed';

/**
 * Reads a card's tick from a day's tracking data.
 * @param day - The day's tracking data, possibly nothing
 * @param card - The card
 * @returns What the user said, or null when nothing
 */
export const readTick = (day: Readonly<Record<string, unknown>> | undefined, card: TickCardKey): boolean | null => {
    const value = day?.[TICK_FIELDS[card]];
    return typeof value === 'boolean' ? value : null;
};

/**
 * How a card stands on a day.
 * @param noted - What the user said, or null
 * @param isPassive - Whether the card ticks itself off
 * @returns The state
 */
export const tickState = (noted: boolean | null, isPassive: boolean): TickState => {
    if (noted !== null) return noted ? 'done' : 'missed';
    return isPassive ? 'assumed' : 'open';
};

/**
 * What a tap on the tick notes. Taking back what was said goes back to nothing noted, so that the day follows the card again.
 * @param noted - What the user said before, or null
 * @param isPassive - Whether the card ticks itself off
 * @returns What to note, or null for nothing
 */
export const toggledTick = (noted: boolean | null, isPassive: boolean): boolean | null => {
    if (isPassive) return noted === false ? null : false;
    return noted === true ? null : true;
};

/** The months the sunscreen card is on Start until the user chooses others: the UV index can reach 3 from March on in Germany. */
export const DEFAULT_SUNSCREEN_MONTHS: readonly number[] = [3, 4, 5, 6, 7, 8, 9, 10];

const MONTHS_PER_YEAR = 12;

/**
 * Makes the stored months of the sunscreen card safe to use.
 * @param stored - Whatever was stored
 * @returns The months, 1 for January, in the order of the year; the default ones when none were stored
 */
export const readSunscreenMonths = (stored: unknown): number[] => {
    if (!Array.isArray(stored)) return [...DEFAULT_SUNSCREEN_MONTHS];
    return Array.from({ length: MONTHS_PER_YEAR }, (_unused, index) => index + 1).filter(month => stored.includes(month));
};
