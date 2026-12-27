import { daysInMonth, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { isOptionalPart } from './muscleGroups';
import type { BodyPart } from './muscleGroups';
import type { SetCount } from './weeklySets';

/** How long someone has trained seriously. */
export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced';

/** A muscle the user wants to bring up (`weak`) or hold back in favour of those (`strong`). */
export type MuscleFocus = 'weak' | 'strong';

/** The muscles with a focus; all others are left out. */
export type MuscleFocuses = Partial<Record<BodyPart, MuscleFocus>>;

/** A range of weekly sets. */
export interface SetRange {
    min: number;
    max: number;
}

// The ranges Jeff Nippard gives (https://jeffnippard.com/blogs/news/how-many-sets-do-you-need), from low
// to high: what a beginner grows on at least; a beginner's 4-8 rising to 8-12; an intermediate's target;
// an advanced one's, which is also what Baz-Valle et al. 2022 found best for trained men; and the high
// volume an advanced lifter may try for 1-2 muscles at a time.
const RANGES: readonly SetRange[] = [{ min: 1, max: 5 }, { min: 4, max: 12 }, { min: 8, max: 15 }, { min: 12, max: 20 }, { min: 15, max: 25 }];
const STEP_OF_LEVEL: Readonly<Record<TrainingLevel, number>> = { beginner: 1, intermediate: 2, advanced: 3 };
const STEP_OF_FOCUS: Readonly<Record<MuscleFocus, number>> = { weak: 1, strong: -1 };

/** The most sets any range reaches, so that every chart of them can be drawn to one scale. */
export const HIGHEST_BEST_SETS = 25;

/**
 * The weekly sets that build a muscle best. A weak point gets the next higher range, a strong one the
 * next lower: about as many sets less as the weak one gets more.
 * @param level - The training level; null when unknown, which counts as trained (Baz-Valle et al. 2022)
 * @param focus - Whether the muscle is a weak or a strong point
 * @returns The range
 */
export const bestWeeklySets = (level: TrainingLevel | null, focus?: MuscleFocus): SetRange => {
    const step = STEP_OF_LEVEL[level ?? 'advanced'] + (focus ? STEP_OF_FOCUS[focus] : 0);
    return RANGES[step] ?? { min: 12, max: 20 };
};

// Bickel et al. 2011: after 16 weeks with 27 weekly sets for the quads, 3 a week kept their size for 32
// weeks in adults of 20 to 35 (https://pubmed.ncbi.nlm.nih.gov/21131862/). They were new to training; for
// advanced lifters, who have more to keep, it is the lower end of the 4-8 sets Nippard gives.
const MINIMUM_SETS = 3;
const ADVANCED_MINIMUM_SETS = 4;

/**
 * The weekly sets that keep a muscle's size.
 * @param level - The training level; null when unknown, which counts as advanced to be on the safe side
 * @returns The number of sets
 */
export const minimumWeeklySets = (level: TrainingLevel | null): number =>
    (level === 'beginner' || level === 'intermediate' ? MINIMUM_SETS : ADVANCED_MINIMUM_SETS);

/**
 * Whether a muscle gets fewer sets than it needs to keep its size.
 * @param count - Its weekly sets; drop sets count too
 * @param minimum - The minimum, see {@link minimumWeeklySets}
 * @returns True below the minimum, to the decimal the app shows
 */
export const isBelowMinimum = (count: SetCount, minimum: number): boolean =>
    Math.round((count.sets + count.drops) * 10) < minimum * 10;

/**
 * How many sets go beyond the best range.
 * @param count - The weekly sets; drop sets count too
 * @param best - The range
 * @returns The sets above its end, to the decimal the app shows; 0 within it
 */
export const setsBeyond = (count: SetCount, best: SetRange): number => Math.max(0, Math.round((count.sets + count.drops - best.max) * 10) / 10);

/** What a body part's weekly sets are measured by. */
export interface SetAims {
    minimum: number;
    best: SetRange;
}

/**
 * The minimum and the best range of a body part.
 * @param part - The body part
 * @param level - The training level; null when unknown
 * @param focus - Whether it is a weak or a strong point
 * @returns Both, or null for an optional part, which has none
 */
export const aimsOf = (part: BodyPart, level: TrainingLevel | null, focus?: MuscleFocus): SetAims | null => {
    if (isOptionalPart(part)) return null;
    const best = bestWeeklySets(level, focus);
    // A strong point of a beginner grows from the first set on.
    return { minimum: Math.min(minimumWeeklySets(level), best.min), best };
};

/** How well a body part is trained; `untrained` is only said of an optional one, `high` of one beyond its best range. */
export type SetsStatus = 'untrained' | 'low' | 'trained' | 'best' | 'high';

/**
 * How well a body part is trained by its weekly sets.
 * @param count - Its weekly sets; drop sets count too
 * @param aims - Its minimum and best range, or null for an optional part
 * @returns `best` within the best range, to the decimal the app shows; `high` beyond it, which may be too much to recover from
 */
export const statusOfSets = (count: SetCount, aims: SetAims | null): SetsStatus => {
    if (!aims) return count.sets + count.drops > 0 ? 'trained' : 'untrained';
    if (isBelowMinimum(count, aims.minimum)) return 'low';
    if (isBelowMinimum(count, aims.best.min)) return 'trained';
    return setsBeyond(count, aims.best) > 0 ? 'high' : 'best';
};

const MONTHS_PER_YEAR = 12;
// The levels' limits, as Nippard draws them: under 12 months, 1 to 4 years, more.
const INTERMEDIATE_FROM_MONTHS = 12;
const ADVANCED_FROM_MONTHS = 48;

// Whole months from a date to today; null for a missing or unreadable date.
const monthsSince = (since: unknown, today: Date): number | null => {
    if (typeof since !== 'string') return null;
    const start = fromLocalISODate(since);
    if (Number.isNaN(start.getTime())) return null;
    const months = (today.getFullYear() - start.getFullYear()) * MONTHS_PER_YEAR + today.getMonth() - start.getMonth();
    return Math.max(0, today.getDate() < start.getDate() ? months - 1 : months);
};

/**
 * The training level, which rises by itself as time goes by.
 * @param since - When the training began, as stored in the profile's settings ('YYYY-MM-DD')
 * @param today - Today
 * @returns The level, or null when the start is unknown
 */
export const trainingLevel = (since: unknown, today: Date): TrainingLevel | null => {
    const months = monthsSince(since, today);
    if (months === null) return null;
    if (months < INTERMEDIATE_FROM_MONTHS) return 'beginner';
    return months < ADVANCED_FROM_MONTHS ? 'intermediate' : 'advanced';
};

/** The years of training that can be chosen; half years only where they matter. */
export const EXPERIENCE_YEARS = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 15, 20] as const;

/**
 * The years of training as the choice shows them: the last one reached.
 * @param since - When the training began
 * @param today - Today
 * @returns One of {@link EXPERIENCE_YEARS}, or null when the start is unknown
 */
export const experienceYears = (since: unknown, today: Date): number | null => {
    const months = monthsSince(since, today);
    if (months === null) return null;
    let reached = 0;
    for (const years of EXPERIENCE_YEARS) {
        if (years * MONTHS_PER_YEAR <= months) reached = years;
    }
    return reached;
};

/**
 * The start of a training that has gone on for some years.
 * @param years - The years, halves allowed
 * @param today - Today
 * @returns The date as 'YYYY-MM-DD'
 */
export const trainingStart = (years: number, today: Date): string => {
    const month = new Date(today.getFullYear(), today.getMonth() - years * MONTHS_PER_YEAR, 1);
    // The 31st of a shorter month is its last day.
    const day = Math.min(today.getDate(), daysInMonth(month.getFullYear(), month.getMonth()));
    return toLocalISODate(new Date(month.getFullYear(), month.getMonth(), day));
};
