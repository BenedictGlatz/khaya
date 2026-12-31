// The alcohol card (#568). Pure, so Start, the MCP server and the score read a day alike.

/** What the card offers to log. */
export type AlcoholDrink = 'beerSmall' | 'beerLarge' | 'wine' | 'spirits';

/** The pure alcohol in each, in g: 0.33 l and 0.5 l of beer at 5 %, 0.125 l of wine at 12 %, 4 cl of spirits at 38 %. */
export const ALCOHOL_GRAMS: Readonly<Record<AlcoholDrink, number>> = { beerSmall: 13, beerLarge: 20, wine: 12, spirits: 12 };

/** One drink logged on a day. The id keeps drinks of two devices apart. */
export interface LoggedDrink {
    id: string;
    drink: AlcoholDrink;
}

/** What a day's tracking data holds about alcohol. */
export interface AlcoholDay {
    drinks: LoggedDrink[];
    /** Whether the user ticked that they drank nothing. */
    isNoneNoted: boolean;
}

/** A day nothing is noted on. */
export const NO_ALCOHOL_NOTED: Readonly<AlcoholDay> = { drinks: [], isNoneNoted: false };

/** The DGE's limits for a week in g of pure alcohol (2024): below the first the risk is low, above the second high. */
export const ALCOHOL_WEEK_LIMITS = { low: 27, high: 81 } as const;

/** From this many drinks on one day it is binge drinking. */
export const BINGE_DRINKS = 5;

/** How the last seven days stand. */
export type AlcoholRisk = 'none' | 'low' | 'moderate' | 'high';

const isLoggedDrink = (value: unknown): value is LoggedDrink => {
    if (typeof value !== 'object' || value === null) return false;
    const { id, drink } = value as { id?: unknown; drink?: unknown };
    return typeof id === 'string' && typeof drink === 'string' && Object.keys(ALCOHOL_GRAMS).includes(drink);
};

/**
 * Reads what a day's tracking data holds about alcohol.
 * @param stored - The day's tracking data, possibly nothing
 * @returns The drinks and whether none was noted; a drink wins over the tick
 */
export const readAlcoholDay = (stored: { alcoholDrinks?: unknown; alcoholNone?: unknown } | undefined): AlcoholDay => {
    const drinks = Array.isArray(stored?.alcoholDrinks) ? stored.alcoholDrinks.filter(isLoggedDrink) : [];
    return { drinks, isNoneNoted: drinks.length === 0 && stored?.alcoholNone === true };
};

/**
 * The pure alcohol of some days.
 * @param days - The days
 * @returns The sum in g
 */
export const alcoholGrams = (days: readonly Readonly<AlcoholDay>[]): number =>
    days.reduce((total, day) => total + day.drinks.reduce((sum, { drink }) => sum + ALCOHOL_GRAMS[drink], 0), 0);

/**
 * How risky the last seven days were.
 * @param grams - Their pure alcohol in g
 * @returns The level by the DGE's limits
 */
export const alcoholRisk = (grams: number): AlcoholRisk => {
    if (grams <= 0) return 'none';
    if (grams < ALCOHOL_WEEK_LIMITS.low) return 'low';
    return grams <= ALCOHOL_WEEK_LIMITS.high ? 'moderate' : 'high';
};

/**
 * What alcohol leaves of a day's points (#568): a day without any counts in full, whatever the week was.
 * @param week - The last seven days, the day itself last
 * @returns 1, a half, or 0
 */
export const alcoholFactor = (week: readonly Readonly<AlcoholDay>[]): number => {
    const day = week[week.length - 1];
    if (!day || day.drinks.length === 0) return 1;
    const risk = alcoholRisk(alcoholGrams(week));
    if (risk === 'high' || day.drinks.length >= BINGE_DRINKS) return 0;
    return risk === 'moderate' ? 0.5 : 1;
};
