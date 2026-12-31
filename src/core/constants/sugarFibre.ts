/**
 * Sugar and fibre beside the macros (#567, ADR 0079): what the day's amounts are compared with.
 * Every figure was read in the source named beside it. They hold for adults.
 */

/** The two values, in the order the app lists them. */
export const SUGAR_FIBRE_KEYS = ['sugar', 'fibre'] as const;

/** Sugar or fibre. */
export type SugarFibreKey = typeof SUGAR_FIBRE_KEYS[number];

/**
 * The most sugar on a day of {@link SUGAR_LIMIT_CALORIES}: all sugar, as on the label. The reference intake of
 * Regulation (EU) No 1169/2011, annex XIII, part B: https://www.legislation.gov.uk/eur/2011/1169/annex/XIII
 */
export const SUGAR_LIMIT_GRAMS = 90;
/** The energy the sugar limit is given for, in kcal, in the same table. */
export const SUGAR_LIMIT_CALORIES = 2000;

/**
 * The least fibre a day: the DGE's guidance value for adults
 * (https://www.dge.de/fileadmin/dok/gesunde-ernaehrung/faq/DGE-FAQ-Ballaststoffe-2021.pdf). There is no upper limit, as EFSA sets
 * none (https://www.dge.de/fileadmin/dok/wissenschaft/referenzwerte/Erratum_Referenzwerte_1_2026.pdf).
 */
export const FIBRE_MINIMUM_GRAMS = 30;
