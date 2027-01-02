/**
 * The smart calorie target (#316): compares how fast the weight really moves
 * with the pace the goal phase aims at, and suggests changing the daily target
 * in small steps. Pure, so the app and the MCP server work it out alike.
 */
import type { GoalPhase, PerPhase } from './calculations';
import { countRefeedDays } from './refeed';
import type { ISODate, WeightHistory } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { StressLevel } from '@core/utils/stress';
import { stressOn } from '@core/utils/stress';

/** Off, suggesting changes to confirm, or changing the target by itself. */
export type TrackerMode = 'off' | 'confirm' | 'auto';
/** The pace in % of the body weight per week, or in kg per week. */
export type RateUnit = 'percent' | 'kg';

/** How fast a phase aims to change the weight, per week; negative is losing. */
export interface PhaseRate {
    value: number;
    unit: RateUnit;
}

/** What the tracker changed: kcal on top of the calculated target, in one phase. */
export interface TrackerAdjustment {
    /** The phase it belongs to; another phase starts from the calculated target again. */
    phase: GoalPhase;
    kcal: number;
    /** When it last changed, as 'YYYY-MM-DD'. */
    changedOn: ISODate;
}

/** A change the tracker made by itself, which Start shows until the user has read it. */
export interface TrackerChangeNote {
    /** kcal a day it added, negative for less. */
    kcalChange: number;
    /** How fast the weight really moved, kg per week. */
    actualKgPerWeek: number;
    /** The pace the phase aims at, kg per week. */
    expectedKgPerWeek: number;
}

/** The tracker's settings and state, kept with the profile settings and synced. */
export interface SmartTrackerSettings {
    mode: TrackerMode;
    rates: PerPhase<PhaseRate>;
    adjustment: TrackerAdjustment | null;
    /** When a suggestion was last turned down; the next comes a week later. */
    dismissedOn: ISODate | null;
    /** The last change made by itself, while the user has not read it yet. */
    unseenChange: TrackerChangeNote | null;
}

/** kcal stored in one kg of body weight, the usual estimate. */
export const KCAL_PER_KG = 7700;
const DAYS_PER_WEEK = 7;
/** Days between two changes, and between a turned-down suggestion and the next. */
export const TRACKER_INTERVAL_DAYS = 7;
/** The largest change at once, in kcal a day. */
export const MAX_TRACKER_STEP = 150;
/** Smaller differences are noise of the scale, not a wrong target. */
export const MIN_TRACKER_STEP = 50;
/** The most the tracker moves the target away from the calculated one, either way. */
export const MAX_TRACKER_ADJUSTMENT = 800;
/** The days of weigh-ins the trend looks at, and how many it needs over how many days. */
export const TREND_WINDOW_DAYS = 21;
export const MIN_TREND_SPAN_DAYS = 14;
export const MIN_TREND_WEIGH_INS = 6;
/** From this stress level a day's weigh-in counts half, and a week this stressful lowers nothing. */
export const HIGH_STRESS = 4;
const STRESSFUL_DAY_WEIGHT = 0.5;
const KCAL_ROUNDING = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The pace of each phase at first: a moderate cut, a lean bulk, a slight surplus in maintenance. */
export const DEFAULT_PHASE_RATES: Readonly<PerPhase<PhaseRate>> = {
    cut: { value: -0.5, unit: 'percent' },
    bulk: { value: 0.25, unit: 'percent' },
    maintenance: { value: 0.05, unit: 'percent' },
};

/** What each phase's pace may be, per unit, and the step of its − and +. */
export const RATE_LIMITS: Readonly<PerPhase<Record<RateUnit, { min: number; max: number }>>> = {
    cut: { percent: { min: -1.5, max: 0 }, kg: { min: -1.5, max: 0 } },
    bulk: { percent: { min: 0, max: 1 }, kg: { min: 0, max: 1 } },
    maintenance: { percent: { min: -0.25, max: 0.25 }, kg: { min: -0.25, max: 0.25 } },
};
export const RATE_STEP = 0.05;

const PHASES: readonly GoalPhase[] = ['bulk', 'cut', 'maintenance'];
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isISODate = (value: unknown): value is ISODate => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const roundTo = (value: number, step: number): number => Math.round(value / step) * step;
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
// Two decimals, so steps of 0.05 do not collect floating-point dust.
const twoDecimals = (value: number): number => Math.round(value * 100) / 100;

/**
 * Keeps a pace within its phase's limits, to the step.
 * @param phase - The phase
 * @param rate - Any pace
 * @returns The pace within the limits of its unit
 */
export const clampRate = (phase: GoalPhase, rate: PhaseRate): PhaseRate => {
    const { min, max } = RATE_LIMITS[phase][rate.unit];
    return { unit: rate.unit, value: twoDecimals(clamp(roundTo(rate.value, RATE_STEP), min, max)) };
};

/**
 * Makes the stored tracker settings safe to use.
 * @param stored - Whatever is stored, possibly nothing
 * @returns Complete settings, off by default
 */
export const normalizeSmartTracker = (stored: unknown): SmartTrackerSettings => {
    const raw = isObject(stored) ? stored : {};
    const mode: TrackerMode = raw.mode === 'confirm' || raw.mode === 'auto' ? raw.mode : 'off';
    const storedRates = isObject(raw.rates) ? raw.rates : {};
    const rates = { ...DEFAULT_PHASE_RATES };
    for (const phase of PHASES) {
        const rate = storedRates[phase];
        if (isObject(rate) && Number.isFinite(rate.value) && (rate.unit === 'percent' || rate.unit === 'kg')) {
            rates[phase] = clampRate(phase, { value: Number(rate.value), unit: rate.unit });
        }
    }
    let adjustment: TrackerAdjustment | null = null;
    const storedAdjustment = raw.adjustment;
    if (isObject(storedAdjustment) && PHASES.includes(storedAdjustment.phase as GoalPhase)
        && Number.isFinite(storedAdjustment.kcal) && isISODate(storedAdjustment.changedOn)) {
        adjustment = {
            phase: storedAdjustment.phase as GoalPhase,
            kcal: clamp(Math.round(Number(storedAdjustment.kcal)), -MAX_TRACKER_ADJUSTMENT, MAX_TRACKER_ADJUSTMENT),
            changedOn: storedAdjustment.changedOn,
        };
    }
    const note = raw.unseenChange;
    const unseenChange: TrackerChangeNote | null = isObject(note) && Number.isFinite(note.kcalChange)
        && Number.isFinite(note.actualKgPerWeek) && Number.isFinite(note.expectedKgPerWeek)
        ? { kcalChange: Number(note.kcalChange), actualKgPerWeek: Number(note.actualKgPerWeek), expectedKgPerWeek: Number(note.expectedKgPerWeek) }
        : null;
    return { mode, rates, adjustment, dismissedOn: isISODate(raw.dismissedOn) ? raw.dismissedOn : null, unseenChange };
};

/**
 * The kcal the tracker adds to the calculated target in a phase: none while it
 * is off, or when its change belongs to another phase.
 * @param tracker - The tracker settings
 * @param phase - The phase the target is for
 * @returns kcal a day, negative for less
 */
export const trackerKcal = (tracker: SmartTrackerSettings, phase: GoalPhase): number =>
    (tracker.mode !== 'off' && tracker.adjustment?.phase === phase ? tracker.adjustment.kcal : 0);

/**
 * A pace in kg per week.
 * @param rate - The pace
 * @param weightKg - Body weight in kg, for a pace in %
 * @returns kg per week, negative for losing
 */
export const rateKgPerWeek = (rate: PhaseRate, weightKg: number): number =>
    (rate.unit === 'kg' ? rate.value : (rate.value / 100) * weightKg);

/**
 * A pace in % of the body weight per week.
 * @param rate - The pace
 * @param weightKg - Body weight in kg, for a pace in kg
 * @returns % per week, or 0 without a weight
 */
export const ratePercentPerWeek = (rate: PhaseRate, weightKg: number): number => {
    if (rate.unit === 'percent') return rate.value;
    return weightKg > 0 ? (rate.value / weightKg) * 100 : 0;
};

/**
 * The daily energy balance a change of weight per week stands for.
 * @param kgPerWeek - kg per week
 * @returns kcal a day, negative for a deficit
 */
export const kcalPerDayFor = (kgPerWeek: number): number => (kgPerWeek * KCAL_PER_KG) / DAYS_PER_WEEK;

/**
 * The change of weight a daily energy balance leads to, the way back from {@link kcalPerDayFor}.
 * @param kcalPerDay - kcal a day, negative for a deficit
 * @returns kg per week
 */
export const kgPerWeekFor = (kcalPerDay: number): number => (kcalPerDay * DAYS_PER_WEEK) / KCAL_PER_KG;

/**
 * The same pace in the other unit, so switching keeps its meaning.
 * @param phase - The phase
 * @param rate - The pace as it is
 * @param unit - The unit to show it in
 * @param weightKg - Body weight in kg
 * @returns The pace in that unit, within its limits
 */
export const convertRate = (phase: GoalPhase, rate: PhaseRate, unit: RateUnit, weightKg: number): PhaseRate => {
    if (rate.unit === unit) return rate;
    const value = unit === 'kg' ? rateKgPerWeek(rate, weightKg) : ratePercentPerWeek(rate, weightKg);
    return clampRate(phase, { value, unit });
};

/**
 * One tap on a pace's − or +.
 * @param phase - The phase
 * @param rate - The pace as it is
 * @param direction - -1 for minus, 1 for plus
 * @returns The pace to store
 */
export const stepRate = (phase: GoalPhase, rate: PhaseRate, direction: 1 | -1): PhaseRate =>
    clampRate(phase, { unit: rate.unit, value: rate.value + direction * RATE_STEP });

/** A weigh-in for the trend, with the stress of its day. */
interface TrendPoint {
    day: number;
    kg: number;
    weight: number;
}

/**
 * How fast the weight moves, from a straight line through the weigh-ins of the
 * last {@link TREND_WINDOW_DAYS} days. A weigh-in on a stressful day counts
 * half: stress holds water, so the scale reads high (#317).
 * @param history - The weight history
 * @param stress - The stress level of each rated day
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns kg per week, or null with too few weigh-ins or too short a span
 */
export const weightTrend = (
    history: WeightHistory,
    stress: Partial<Record<ISODate, StressLevel>>,
    today: ISODate,
): number | null => {
    const firstDay = toLocalISODate(addDays(fromLocalISODate(today), -(TREND_WINDOW_DAYS - 1)));
    const points: TrendPoint[] = [];
    for (const [date, record] of Object.entries(history)) {
        if (date < firstDay || date > today || !(record.weight > 0)) continue;
        points.push({
            day: fromLocalISODate(date).getTime() / MS_PER_DAY,
            kg: record.weight,
            weight: stressOn(stress, date) >= HIGH_STRESS ? STRESSFUL_DAY_WEIGHT : 1,
        });
    }
    if (points.length < MIN_TREND_WEIGH_INS) return null;
    const days = points.map(point => point.day);
    if (Math.max(...days) - Math.min(...days) < MIN_TREND_SPAN_DAYS) return null;

    // Weighted least squares: the slope of the line in kg per day.
    let totalWeight = 0;
    let meanDay = 0;
    let meanKg = 0;
    for (const point of points) {
        totalWeight += point.weight;
        meanDay += point.weight * point.day;
        meanKg += point.weight * point.kg;
    }
    meanDay /= totalWeight;
    meanKg /= totalWeight;
    let covariance = 0;
    let variance = 0;
    for (const point of points) {
        covariance += point.weight * (point.day - meanDay) * (point.kg - meanKg);
        variance += point.weight * (point.day - meanDay) ** 2;
    }
    return variance > 0 ? (covariance / variance) * DAYS_PER_WEEK : null;
};

/** What the tracker makes of the last weeks. */
export type TrackerSuggestion =
    /** Nothing to change: off, too soon, too little data, or on pace. */
    | { kind: 'none' }
    /** The target would go down, but the last week was stressful, so the scale is not trusted. */
    | { kind: 'stress'; actualKgPerWeek: number; expectedKgPerWeek: number }
    /** Change the target by `kcalChange`, to `adjustment` in all. */
    | { kind: 'change'; kcalChange: number; adjustment: TrackerAdjustment; actualKgPerWeek: number; expectedKgPerWeek: number };

/** What {@link suggestTrackerChange} works from. */
export interface TrackerInput {
    tracker: SmartTrackerSettings;
    phase: GoalPhase;
    history: WeightHistory;
    stress: Partial<Record<ISODate, StressLevel>>;
    today: ISODate;
    /** Current body weight in kg. */
    weightKg: number;
    /** The phase's refeed days (#446), on which no change is expected. */
    refeedDays?: readonly ISODate[];
    /**
     * The pace of the phase's own goal (#611), in place of the one set for the phase, and the day it was set: weigh-ins
     * from before it belong to another target and say nothing about this one.
     */
    goal?: { kgPerWeek: number; since: ISODate } | null;
}

// Whether a date lies less than the tracker's interval before today.
const withinInterval = (date: ISODate | null, today: ISODate): boolean =>
    date !== null && date > toLocalISODate(addDays(fromLocalISODate(today), -TRACKER_INTERVAL_DAYS));

// The average stress of the last seven days; one that was not rated counts as an ordinary day.
const averageStressOfWeek = (stress: Partial<Record<ISODate, StressLevel>>, today: ISODate): number => {
    let total = 0;
    for (let back = 0; back < DAYS_PER_WEEK; back++) {
        total += stressOn(stress, toLocalISODate(addDays(fromLocalISODate(today), -back)));
    }
    return total / DAYS_PER_WEEK;
};

/**
 * Whether and how much to change the daily target (#316). The difference
 * between the pace aimed at and the real one, in kg per week, stands for
 * 7700 kcal per kg; the change is at most 150 kcal, at most once a week, and
 * only when the weigh-ins of the last three weeks span two of them. After a
 * stressful week it does not lower the target, nor in the week after a refeed
 * day, whose carbs hold water too (#446).
 * @param input - The tracker, the phase, the weigh-ins, the stress and today
 * @returns The suggestion
 */
export const suggestTrackerChange = (input: TrackerInput): TrackerSuggestion => {
    const { tracker, phase, stress, today, weightKg, refeedDays = [], goal = null } = input;
    const history = goal ? Object.fromEntries(Object.entries(input.history).filter(([date]) => date >= goal.since)) : input.history;
    if (tracker.mode === 'off' || !(weightKg > 0)) return { kind: 'none' };
    const current = tracker.adjustment?.phase === phase ? tracker.adjustment : null;
    if (withinInterval(current?.changedOn ?? null, today) || withinInterval(tracker.dismissedOn, today)) return { kind: 'none' };

    const actualKgPerWeek = weightTrend(history, stress, today);
    if (actualKgPerWeek === null) return { kind: 'none' };
    const daysAgo = (days: number): ISODate => toLocalISODate(addDays(fromLocalISODate(today), -days));
    const refeedShare = countRefeedDays(refeedDays, daysAgo(TREND_WINDOW_DAYS - 1), today) / (TREND_WINDOW_DAYS - 1);
    const expectedKgPerWeek = (goal?.kgPerWeek ?? rateKgPerWeek(tracker.rates[phase], weightKg)) * (1 - refeedShare);

    const wanted = kcalPerDayFor(expectedKgPerWeek - actualKgPerWeek);
    if (Math.abs(wanted) < MIN_TRACKER_STEP) return { kind: 'none' };
    const currentKcal = current?.kcal ?? 0;
    const step = clamp(roundTo(wanted, KCAL_ROUNDING), -MAX_TRACKER_STEP, MAX_TRACKER_STEP);
    const kcal = clamp(currentKcal + step, -MAX_TRACKER_ADJUSTMENT, MAX_TRACKER_ADJUSTMENT);
    if (kcal === currentKcal) return { kind: 'none' };
    if (kcal < currentKcal && countRefeedDays(refeedDays, daysAgo(DAYS_PER_WEEK), today) > 0) return { kind: 'none' };

    if (kcal < currentKcal && averageStressOfWeek(stress, today) >= HIGH_STRESS) {
        return { kind: 'stress', actualKgPerWeek, expectedKgPerWeek };
    }
    return {
        kind: 'change',
        kcalChange: kcal - currentKcal,
        adjustment: { phase, kcal, changedOn: today },
        actualKgPerWeek,
        expectedKgPerWeek,
    };
};

/** A suggested change, as {@link suggestTrackerChange} gives it. */
export type TrackerChange = Extract<TrackerSuggestion, { kind: 'change' }>;

/**
 * The tracker after taking a change: its new kcal, and, when it changed the
 * target by itself, the note Start shows about it.
 * @param tracker - The tracker settings
 * @param change - The suggested change
 * @param byItself - Whether the tracker made it without asking (automatic mode)
 * @returns The settings to store
 */
export const applyTrackerChange = (tracker: SmartTrackerSettings, change: TrackerChange, byItself: boolean): SmartTrackerSettings => ({
    ...tracker,
    adjustment: change.adjustment,
    unseenChange: byItself
        ? { kcalChange: change.kcalChange, actualKgPerWeek: change.actualKgPerWeek, expectedKgPerWeek: change.expectedKgPerWeek }
        : null,
});

/**
 * The tracker after the user turned a suggestion down: it asks again in a week.
 * @param tracker - The tracker settings
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns The settings to store
 */
export const dismissTrackerChange = (tracker: SmartTrackerSettings, today: ISODate): SmartTrackerSettings => ({
    ...tracker,
    dismissedOn: today,
});

/**
 * The tracker for a new phase: its change is dropped, and the new phase starts
 * from the calculated target.
 * @param tracker - The tracker settings
 * @returns The settings to store
 */
export const resetTrackerChange = (tracker: SmartTrackerSettings): SmartTrackerSettings => ({
    ...tracker,
    adjustment: null,
    unseenChange: null,
});
