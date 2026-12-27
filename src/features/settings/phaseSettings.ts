/**
 * The settings screen's arithmetic, free of React: the bulk and cut percent
 * fields with their limits, the range limiters, what each phase means in
 * calories, and merging a change into the stored settings.
 */
import {
    DEFAULT_PHASE_PERCENTS,
    DEFAULT_RANGE_LIMITERS,
    PHASE_PERCENT_MAX_BULK,
    PHASE_PERCENT_MAX_CUT,
    PHASE_PERCENT_MIN_BULK,
    PHASE_PERCENT_MIN_CUT,
    activityHoursFor,
    calculateAge,
    calculateBMR,
    calculateTDEE,
    normalizePhasePercents,
    normalizePlannedPhases,
    normalizeProfileSettings,
    normalizeProteinPerKg,
    normalizeRangeLimiters,
    normalizeSmartTracker,
} from '@core/calculations';
import { PROTEIN_PER_KG_STEP } from '@core/constants';
import type { AverageDay, GoalPhase, PerPhase, PlannedPhase, ProfileSettings, RawProfileSettings, SmartTrackerSettings } from '@core/calculations';
import type { UserProfile, WeightEntry } from '@core/storage/types';
import { toWeekStartDay } from '@core/utils/dates';

/** The phases whose percent the user can change; maintenance is fixed. */
export type AdjustablePhase = Exclude<GoalPhase, 'maintenance'>;

/** The percent range each adjustable phase allows. */
export const PHASE_PERCENT_LIMITS: Readonly<Record<AdjustablePhase, { min: number; max: number }>> = {
    bulk: { min: PHASE_PERCENT_MIN_BULK, max: PHASE_PERCENT_MAX_BULK },
    cut: { min: PHASE_PERCENT_MIN_CUT, max: PHASE_PERCENT_MAX_CUT },
};

/** The settings this screen edits, read from the stored settings with safe defaults. */
export interface EditableSettings {
    notifications: boolean;
    /** 0 = Sunday … 6 = Saturday, as `Date.getDay()`. */
    weekStartDay: number;
    /** Start counts the day's planned meals as eaten, not only the ticked ones (#245). */
    startCountsPlanned: boolean;
    /** The app's own sounds, for ticking off, drinking and saving (#450). */
    appSounds: boolean;
    /** The chameleon makes sounds. */
    chameleonSounds: boolean;
    /** The rest after a set comes as a small capsule instead of the large ring. */
    restStartsSmall: boolean;
    phasePercents: PerPhase<number>;
    rangeLimiters: PerPhase<number>;
    /** Protein in g per kg of body weight per phase (#323). */
    proteinPerKg: PerPhase<number>;
    /** The smart calorie target's mode, paces and state (#316). */
    smartTracker: SmartTrackerSettings;
    /** The phases planned after the current one (#333). */
    plannedPhases: PlannedPhase[];
    /** Whether a cut earns refeed days (#446). */
    refeedOn: boolean;
}

/** A change to the stored settings; percents and limiters may name a single phase. */
export interface SettingsChange {
    notifications?: boolean;
    weekStartDay?: number;
    startCountsPlanned?: boolean;
    appSounds?: boolean;
    chameleonSounds?: boolean;
    restStartsSmall?: boolean;
    phasePercents?: Partial<PerPhase<number>>;
    rangeLimiters?: Partial<PerPhase<number>>;
    proteinPerKg?: Partial<PerPhase<number>>;
    smartTracker?: SmartTrackerSettings;
    plannedPhases?: PlannedPhase[];
    refeedOn?: boolean;
}

/**
 * Reads the editable settings out of whatever is stored.
 * @param settings - The stored settings, possibly incomplete
 * @returns The settings with defaults for anything missing or malformed
 */
export const toEditableSettings = (settings: RawProfileSettings | null | undefined): EditableSettings => {
    const normalized = normalizeProfileSettings(settings);
    return {
        notifications: typeof normalized.notifications === 'boolean' ? normalized.notifications : true,
        weekStartDay: toWeekStartDay(normalized.weekStartDay),
        startCountsPlanned: normalized.startCountsPlanned === true,
        appSounds: normalized.appSounds !== false,
        chameleonSounds: normalized.chameleonSounds !== false,
        restStartsSmall: normalized.restStartsSmall === true,
        phasePercents: normalized.phasePercents,
        rangeLimiters: normalized.rangeLimiters,
        proteinPerKg: normalized.proteinPerKg,
        smartTracker: normalizeSmartTracker(normalized.smartTracker),
        plannedPhases: normalizePlannedPhases(normalized.plannedPhases),
        refeedOn: normalized.refeedOn === true,
    };
};

/**
 * Applies a change to the stored settings, keeping every other setting.
 * @param current - The stored settings
 * @param change - What changed
 * @returns The settings to store, normalized
 */
export const mergeSettings = (current: RawProfileSettings | null | undefined, change: SettingsChange): ProfileSettings => {
    const normalized = normalizeProfileSettings(current);
    return {
        ...normalized,
        ...change,
        phasePercents: normalizePhasePercents({ ...normalized.phasePercents, ...change.phasePercents }),
        rangeLimiters: normalizeRangeLimiters({ ...normalized.rangeLimiters, ...change.rangeLimiters }),
        proteinPerKg: normalizeProteinPerKg({ ...normalized.proteinPerKg, ...change.proteinPerKg }),
        smartTracker: normalizeSmartTracker(change.smartTracker ?? normalized.smartTracker),
    };
};

/**
 * Keeps a percent inside its phase's limits.
 * @param phase - Bulk or cut
 * @param percent - Any percent
 * @returns The clamped percent
 */
export const clampPhasePercent = (phase: AdjustablePhase, percent: number): number => {
    const { min, max } = PHASE_PERCENT_LIMITS[phase];
    return Math.max(min, Math.min(max, percent));
};

/**
 * Filters a percent field while typing: digits and one leading minus.
 * @param text - What the user typed
 * @returns The allowed characters
 */
export const sanitizePercentText = (text: string): string => text.replace(/[^0-9-]/g, '').replace(/(?!^)-/g, '');

/**
 * Filters a range-limiter field while typing: digits only.
 * @param text - What the user typed
 * @returns The allowed characters
 */
export const sanitizeRangeText = (text: string): string => text.replace(/[^0-9]/g, '');

// A whole number from a field, or null when it holds none.
const parseWholeNumber = (text: string): number | null => {
    const parsed = parseInt(text, 10);
    return Number.isFinite(parsed) ? parsed : null;
};

/**
 * The percent to store when a field or slider is committed: rounded, clamped,
 * and the phase's default when the field holds no number.
 * @param phase - Bulk or cut
 * @param input - The slider value, or the field text
 * @returns The percent to store
 */
export const resolvePhasePercent = (phase: AdjustablePhase, input: number | string): number => {
    const parsed = typeof input === 'number' ? Math.round(input) : parseWholeNumber(input);
    return clampPhasePercent(phase, parsed ?? DEFAULT_PHASE_PERCENTS[phase]);
};

/**
 * The range limiter to store when its field is committed; the phase's default
 * when the field holds no number.
 * @param phase - Bulk or cut
 * @param text - The field text
 * @returns The limiter in kcal, at least 0
 */
export const resolveRangeLimiter = (phase: AdjustablePhase, text: string): number => {
    const parsed = parseWholeNumber(text);
    return parsed !== null && parsed >= 0 ? parsed : DEFAULT_RANGE_LIMITERS[phase];
};

/**
 * Where the slider sits while the user types: the typed percent, clamped, or
 * the stored one while the field holds no number.
 * @param phase - Bulk or cut
 * @param text - The field text
 * @param storedPercent - The percent last stored
 * @returns The slider value
 */
export const sliderPercent = (phase: AdjustablePhase, text: string, storedPercent: number): number => {
    const parsed = parseWholeNumber(text);
    return parsed === null ? storedPercent : clampPhasePercent(phase, parsed);
};

/**
 * What a percent adjustment means in calories.
 * @param tdee - Total daily energy expenditure in kcal
 * @param percent - Adjustment in percent; negative for a deficit
 * @returns The day's total and the change against the TDEE, both rounded
 */
export const phaseCalories = (tdee: number, percent: number): { total: number; change: number } => ({
    total: Math.round(tdee * (1 + percent / 100)),
    change: Math.round((tdee * percent) / 100),
});

/**
 * The user's TDEE from the profile and the latest weigh-in, on the average day.
 * @param profile - The stored profile
 * @param latestWeight - The latest weigh-in
 * @param average - The average day of a training rhythm (ADR 0060), or null for that of the week
 * @returns TDEE in kcal, or null when the profile or weight is missing or incomplete
 */
export const userTdee = (profile: UserProfile | null, latestWeight: WeightEntry | null, average: AverageDay | null = null): number | null => {
    if (!profile || !latestWeight || !profile.height || !profile.birthday) return null;
    const age = calculateAge(profile.birthday);
    const bmr = calculateBMR(latestWeight.weight, profile.height, age, profile.gender ?? 'M');
    const tdee = calculateTDEE(bmr, activityHoursFor(profile, average));
    return tdee > 0 ? tdee : null;
};

/** How far one tap on the allowed deviation's − or + moves it, in kcal. */
export const RANGE_LIMITER_STEP = 10;

/**
 * One tap on a phase's − or +: a percent less or more, within the phase's limits.
 * @param phase - Bulk or cut
 * @param currentPercent - The percent shown now
 * @param direction - -1 for minus, 1 for plus
 * @returns The percent to store
 */
export const stepPhasePercent = (phase: AdjustablePhase, currentPercent: number, direction: 1 | -1): number =>
    clampPhasePercent(phase, currentPercent + direction);

/**
 * One tap on the allowed deviation's − or +: ten kcal less or more, never below 0.
 * @param currentKcal - The deviation shown now
 * @param direction - -1 for minus, 1 for plus
 * @returns The deviation to store
 */
export const stepRangeLimiter = (currentKcal: number, direction: 1 | -1): number =>
    Math.max(0, currentKcal + direction * RANGE_LIMITER_STEP);

/**
 * One tap on a phase's protein − or +: a tenth of a gram per kg less or more,
 * within the allowed range (#323).
 * @param current - The protein per kg shown now
 * @param direction - -1 for minus, 1 for plus
 * @returns The protein per kg to store
 */
export const stepProteinPerKg = (current: number, direction: 1 | -1): number => {
    // Through the normalizer, so the value stays in range and to one decimal.
    const next = current + direction * PROTEIN_PER_KG_STEP;
    return normalizeProteinPerKg({ bulk: next }).bulk;
};
