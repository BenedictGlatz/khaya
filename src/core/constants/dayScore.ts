/**
 * The score of a day (#564, ADR 0082): how many points each part has, and from where on it gives all or none of them.
 * The points are decided. Whatever is marked as a proposal still waits for the owner's word.
 */

/** Everything is counted in tenths of a point, so that whole numbers add up without rounding errors. */
export const TENTHS_PER_POINT = 10;

/** The points of a day, in tenths: 100 points. */
export const DAY_SCORE_TENTHS = 1000;

/**
 * The points of each part, in tenths. A part that is not counted leaves its points to the others of its own group, by
 * their size, so the groups decide who takes over from whom.
 */
export const SCORE_WEIGHTS = {
    movement: 400,
    activity: 350,
    training: 200,
    steps: 150,
    heart: 50,
    food: 250,
    energy: 120,
    water: 30,
    macros: 75,
    protein: 25,
    sugar: 20,
    fibre: 20,
    fat: 5,
    carbs: 5,
    micronutrients: 25,
    sleep: 200,
    regularity: 120,
    duration: 80,
    contacts: 150,
} as const;

/** Proposal: over how many days, the day itself included, it is seen whether somebody trains regularly. */
export const TRAINING_REGULARITY_DAYS = 28;
/** Decided (#556): this share of the planned trainings is regular, so a cold costs nothing. */
export const REGULAR_TRAINING_SHARE = 0.8;
/** Proposal: with fewer planned trainings behind them, nobody can be called irregular yet, and a rest day gives everything. */
export const MIN_PLANNED_TRAININGS = 3;

/** Decided (#577): a training made up within this many days counts for its own day in full. */
export const MAKE_UP_DAYS = 2;
/** Decided (#577): a day without any entry gives at most this, in tenths, whatever the cards assume. */
export const MAX_TENTHS_WITHOUT_ENTRIES = 200;

/** What a sauna gives on top, in tenths (#623). It only fills what is missing to the day's 100 points. */
export const SAUNA_BONUS_TENTHS = 50;
/** From this day on water counts (#622). Before, nobody could know that it would. */
export const WATER_COUNTS_FROM = '2027-01-03';

/** Proposal: this far from the energy target, either way, still gives everything. */
export const ENERGY_TOLERANCE = 0.1;
/** Proposal: this far from the energy target, either way, gives nothing. */
export const ENERGY_ZERO_DEVIATION = 0.5;
/** Proposal: from this share of its minimum on, a macro gives everything. */
export const MACRO_FULL_SHARE = 0.9;
/** Proposal: at this many times its limit, sugar gives nothing. */
export const SUGAR_ZERO_FACTOR = 2;

/** Proposal: over how many days, the day itself included, the nights are looked at; the sleep card shows as many. */
export const SLEEP_SCORE_DAYS = 7;
/** Proposal: up to this average deviation, in minutes, the times are regular. */
export const REGULAR_SLEEP_DEVIATION = 30;
/** Proposal: from this average deviation on, in minutes, regularity gives nothing. */
export const IRREGULAR_SLEEP_DEVIATION = 120;
/**
 * The hours of sleep the National Sleep Foundation recommends: 7 to 9 for adults, 8 to 10 for teenagers
 * (Hirshkowitz 2015, https://pubmed.ncbi.nlm.nih.gov/29073412/).
 */
export const RECOMMENDED_SLEEP_HOURS = { adult: { min: 7, max: 9 }, minor: { min: 8, max: 10 } } as const;
/** Proposal: this many hours outside the recommended ones, sleep gives nothing for its duration. */
export const SLEEP_ZERO_HOURS = 3;
