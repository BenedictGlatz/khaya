/**
 * Refeed days (#446, ADR 0046): in a cut, days at maintenance are earned by
 * dieting, saved up and spent. Only the days spent are stored; what is saved
 * always follows from the phase's first day and those days.
 */
import { normalizeGoalPhase } from './calculations';
import type { RawProfileSettings } from './calculations';
import { MAX_SAVED_REFEED_DAYS, REFEED_CHOICE_DAYS, REFEED_DAYS_EARNED, REFEED_EARN_CUT_DAYS, REFEED_MAX_PER_WEEK } from '@core/constants';
import { addDays, daysBetween, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { ISODate } from '@core/storage/types';

const DAYS_PER_WEEK = 7;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Makes the stored refeed days safe to use.
 * @param stored - Whatever is stored, possibly nothing
 * @returns The days, each once, oldest first
 */
export const normalizeRefeedDays = (stored: unknown): ISODate[] => {
    if (!Array.isArray(stored)) return [];
    const days = (stored as unknown[]).filter((day): day is ISODate => typeof day === 'string' && ISO_DATE.test(day));
    return [...new Set(days)].sort();
};

/**
 * The refeed days that count: none while they are switched off or outside a cut.
 * @param settings - The stored profile settings
 * @returns The days, oldest first
 */
export const activeRefeedDays = (settings: RawProfileSettings | null | undefined): ISODate[] =>
    (settings?.refeedOn === true && normalizeGoalPhase(settings.goalPhase) === 'cut' ? normalizeRefeedDays(settings.refeedDays) : []);

/** What the saved days are worked out from. */
export interface RefeedPlan {
    /** The first day of the cut. */
    start: ISODate;
    /** Its last day, after which none can be planned; an end before today does not count. */
    end: ISODate;
    today: ISODate;
    /** The refeed days taken and planned. */
    days: readonly ISODate[];
}

interface Replay {
    saved: number;
    /** Cut days since days were last earned. */
    cutDays: number;
    /** Refeed days with nothing saved to pay for them. */
    unpaid: number;
}

const dayNumber = (start: ISODate, date: ISODate): number => daysBetween(fromLocalISODate(start), fromLocalISODate(date));

// Goes through the cut day by day, up to but without day number `until`.
const replay = (refeeds: ReadonlySet<number>, until: number): Replay => {
    const state: Replay = { saved: 0, cutDays: 0, unpaid: 0 };
    for (let day = 0; day < until; day++) {
        if (refeeds.has(day)) {
            if (state.saved > 0) state.saved -= 1;
            else state.unpaid += 1;
            continue;
        }
        state.cutDays += 1;
        if (state.cutDays === REFEED_EARN_CUT_DAYS) {
            state.cutDays = 0;
            state.saved = Math.min(MAX_SAVED_REFEED_DAYS, state.saved + REFEED_DAYS_EARNED);
        }
    }
    return state;
};

const refeedNumbers = (plan: RefeedPlan): Set<number> => new Set(plan.days.map(day => dayNumber(plan.start, day)));

// Whether every added day is paid for by days saved before it, also those already planned after it.
const canPay = (refeeds: ReadonlySet<number>, added: readonly number[]): boolean => {
    const all = new Set([...refeeds, ...added]);
    const until = Math.max(...all) + 1;
    // Days that were never paid for, after the phase's start was moved, do not stand in the way.
    return replay(all, until).unpaid <= replay(refeeds, until).unpaid;
};

// Whether a day may join: at most two refeed days in any seven days around it.
const keepsWeeklyLimit = (refeeds: ReadonlySet<number>, day: number): boolean => {
    for (let first = day - DAYS_PER_WEEK + 1; first <= day; first++) {
        let count = 1;
        for (let other = first; other < first + DAYS_PER_WEEK; other++) if (other !== day && refeeds.has(other)) count += 1;
        if (count > REFEED_MAX_PER_WEEK) return false;
    }
    return true;
};

const isWithinCut = (plan: RefeedPlan, date: ISODate): boolean =>
    date >= plan.today && date >= plan.start && (plan.end < plan.today || date <= plan.end);

const weekFrom = (date: ISODate): ISODate[] =>
    Array.from({ length: DAYS_PER_WEEK }, (_, index) => toLocalISODate(addDays(fromLocalISODate(date), index)));

/**
 * Whether a single day can be made a refeed day.
 * @param plan - The cut and its refeed days
 * @param date - The day
 * @returns True when it lies ahead in the cut, is paid for and keeps to two in seven days
 */
export const canTakeRefeedDay = (plan: RefeedPlan, date: ISODate): boolean => {
    if (!isWithinCut(plan, date) || plan.days.includes(date)) return false;
    const refeeds = refeedNumbers(plan);
    const day = dayNumber(plan.start, date);
    return keepsWeeklyLimit(refeeds, day) && canPay(refeeds, [day]);
};

/**
 * Whether seven days in a row can be made a refeed week, which takes all seven saved days.
 * @param plan - The cut and its refeed days
 * @param date - The week's first day
 * @returns True when the whole week lies ahead in the cut and is paid for
 */
export const canTakeRefeedWeek = (plan: RefeedPlan, date: ISODate): boolean => {
    const week = weekFrom(date);
    if (week.some(day => !isWithinCut(plan, day) || plan.days.includes(day))) return false;
    return canPay(refeedNumbers(plan), week.map(day => dayNumber(plan.start, day)));
};

/**
 * Adds a refeed day or a whole week.
 * @param days - The refeed days so far
 * @param date - The day, or the week's first day
 * @param wholeWeek - Whether to add the seven days from it
 * @returns The new days, oldest first
 */
export const addRefeed = (days: readonly ISODate[], date: ISODate, wholeWeek: boolean): ISODate[] =>
    normalizeRefeedDays([...days, ...(wholeWeek ? weekFrom(date) : [date])]);

/** What is saved right now. */
export interface RefeedBalance {
    /** Days free to spend, without those already planned. */
    saved: number;
    /** Refeed days from today on. */
    planned: ISODate[];
    /** Cut days, today included, until the next days are earned. */
    cutDaysUntilNext: number;
    /** Whether nothing more can be saved, so the next days are lost. */
    isFull: boolean;
    isRefeedToday: boolean;
}

/**
 * How many refeed days are saved, planned and next to come.
 * @param plan - The cut and its refeed days
 * @returns The balance as of today
 */
export const refeedBalance = (plan: RefeedPlan): RefeedBalance => {
    const now = replay(refeedNumbers(plan), dayNumber(plan.start, plan.today));
    const planned = plan.days.filter(day => day >= plan.today);
    // Days planned further ahead may be paid for by days still to be earned.
    const saved = Math.max(0, now.saved - planned.length);
    return {
        saved,
        planned,
        cutDaysUntilNext: REFEED_EARN_CUT_DAYS - now.cutDays,
        isFull: saved >= MAX_SAVED_REFEED_DAYS,
        isRefeedToday: plan.days.includes(plan.today),
    };
};

/** A day the user can choose from. */
export interface RefeedChoice {
    date: ISODate;
    taken: boolean;
    canTakeDay: boolean;
    canTakeWeek: boolean;
}

/**
 * The days to choose from: the next two weeks, today included.
 * @param plan - The cut and its refeed days
 * @returns Each day with what can be done with it
 */
export const refeedChoices = (plan: RefeedPlan): RefeedChoice[] =>
    Array.from({ length: REFEED_CHOICE_DAYS }, (_, index) => {
        const date = toLocalISODate(addDays(fromLocalISODate(plan.today), index));
        return { date, taken: plan.days.includes(date), canTakeDay: canTakeRefeedDay(plan, date), canTakeWeek: canTakeRefeedWeek(plan, date) };
    });

/**
 * How many refeed days lie in a span of days.
 * @param days - The refeed days
 * @param from - The first day of the span
 * @param to - The day after its last day
 * @returns Their number
 */
export const countRefeedDays = (days: readonly ISODate[], from: ISODate, to: ISODate): number =>
    days.filter(day => day >= from && day < to).length;
