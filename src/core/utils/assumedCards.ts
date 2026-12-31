// What a passive card of Start assumes about a day (#565, ADR 0083). Pure, so Start, the MCP server and the score read a day alike.

/** The passive cards that count a goal as reached until the user says otherwise. */
export type AssumedCard = 'water' | 'steps';

/** The field of a day's tracking data that says a card's assumption does not hold. */
export const MISSED_FIELDS: Readonly<Record<AssumedCard, string>> = { water: 'waterMissed', steps: 'stepsMissed' };

/**
 * Whether the user took a passive card's tick away on a day.
 * @param day - The day's tracking data, possibly nothing
 * @param card - The card
 * @returns True when they did
 */
export const isMissed = (day: Readonly<Record<string, unknown>> | undefined, card: AssumedCard): boolean => day?.[MISSED_FIELDS[card]] === true;
