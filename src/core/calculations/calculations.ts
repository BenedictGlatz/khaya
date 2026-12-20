// Basal metabolic rate (Grundumsatz) and PAL-based energy demand calculations.
// Formulas follow the project specification.

import {
    CALORIES_PER_GRAM,
    FAT_GRAMS_PER_KG,
    MINIMUM_CARBS_GRAMS,
    PROTEIN_GRAMS_PER_KG,
    PROTEIN_PER_KG_MAX,
    PROTEIN_PER_KG_MIN,
    REFERENCE_BODY_FAT_PERCENT,
    MINIMUM_TARGET_CALORIES,
} from '@core/constants';
import { parseBirthday } from '@core/utils/dates';
import { fatFreeMass } from './bodyFat';

/** Biological sex as stored on the profile: 'M' or 'F'. */
export type Gender = 'M' | 'F';

/** The diet phase a user is in. */
export type GoalPhase = 'bulk' | 'cut' | 'maintenance';

/** One value per goal phase, e.g. the calorie adjustment in percent. */
export type PerPhase<T> = Record<GoalPhase, T>;

/** Hours spent per activity category in a day; all six add up to 24. */
export type ActivityHours = Record<keyof typeof ACTIVITY_LEVELS, number>;

/** Daily macro targets in grams: each one the least to eat (#318). */
export interface MacroTargets {
    protein: number;
    carbs: number;
    fat: number;
}

/**
 * Profile settings as they come out of storage or user input. Every field may
 * be missing or malformed; the normalizers below turn them into safe values.
 */
export interface RawProfileSettings {
    goalPhase?: string | null;
    phasePercents?: Partial<Record<GoalPhase, unknown>> | null;
    rangeLimiters?: Partial<Record<GoalPhase, unknown>> | null;
    proteinPerKg?: Partial<Record<GoalPhase, unknown>> | null;
    [key: string]: unknown;
}

/** Profile settings after normalization: every phase field is valid. */
export type ProfileSettings<T extends RawProfileSettings = RawProfileSettings> = Omit<
    T,
    'goalPhase' | 'phasePercents' | 'rangeLimiters' | 'proteinPerKg'
> & {
    goalPhase: GoalPhase;
    phasePercents: PerPhase<number>;
    rangeLimiters: PerPhase<number>;
    /** Protein to eat at least, in g per kg of body weight, per phase (#323). */
    proteinPerKg: PerPhase<number>;
};

/**
 * Calculate basal metabolic rate using the Harris-Benedict formula.
 * @param weight - Body weight in kg
 * @param height - Height in cm
 * @param age - Age in years
 * @param gender - 'M' for male or 'F' for female; anything else counts as 'M'
 * @returns Rounded BMR value in kcal
 */
export const calculateBMR = (weight: number, height: number, age: number, gender: Gender | string): number => {
    if (!weight || !height || !age) return 0;

    // Harris-Benedict variant provided in requirements.
    const normalizedGender: Gender = gender === 'F' ? 'F' : 'M';
    const bmr = normalizedGender === 'M'
        ? 66.473 + (13.752 * weight) + (5.003 * height) - (6.755 * age)
        : 655.096 + (9.563 * weight) + (1.850 * height) - (4.676 * age);

    return Math.round(bmr);
};

// PAL values (ranges converted to mean values).
export const ACTIVITY_LEVELS = {
    sleep: 0.95,
    sitLie: 1.2,
    sit: 1.45,
    sitWalk: 1.65,
    walkStand: 1.85,
    stressful: 2.2,
} as const;

export const DEFAULT_GOAL_PHASE: GoalPhase = 'maintenance';
export const DEFAULT_PHASE_PERCENTS: PerPhase<number> = {
    bulk: 10,
    cut: -15,
    maintenance: 3.5,
};
export const DEFAULT_RANGE_LIMITERS: PerPhase<number> = {
    bulk: 100,
    cut: 100,
    maintenance: 100,
};

export const PHASE_PERCENT_MIN_BULK = 0;
export const PHASE_PERCENT_MAX_BULK = 50;
export const PHASE_PERCENT_MIN_CUT = -50;
export const PHASE_PERCENT_MAX_CUT = 0;
export const PHASE_PERCENT_MIN = -50;
export const PHASE_PERCENT_MAX = 50;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

// Read a stored value as a number, or fall back when it is not a finite one.
const finiteOr = (value: unknown, fallback: number): number =>
    (Number.isFinite(Number(value)) ? Number(value) : fallback);

/**
 * Normalize a goal phase string to a valid phase identifier.
 * @param goal - Raw goal phase value; the legacy 'maintain' maps to 'maintenance'
 * @returns One of 'bulk', 'cut', or 'maintenance'
 */
export const normalizeGoalPhase = (goal: string | null | undefined): GoalPhase => {
    if (goal === 'maintain') return 'maintenance';
    if (goal === 'bulk' || goal === 'cut' || goal === 'maintenance') return goal;
    return DEFAULT_GOAL_PHASE;
};

/**
 * Normalize range limiter values with safe defaults.
 * @param rangeLimiters - Raw range limiter settings
 * @returns Normalized range limiters for bulk, cut, and maintenance
 */
export const normalizeRangeLimiters = (
    rangeLimiters?: Partial<Record<GoalPhase, unknown>> | null,
): PerPhase<number> => {
    const safeInput = rangeLimiters || {};
    return {
        bulk: Math.max(0, finiteOr(safeInput.bulk, DEFAULT_RANGE_LIMITERS.bulk)),
        cut: Math.max(0, finiteOr(safeInput.cut, DEFAULT_RANGE_LIMITERS.cut)),
        maintenance: Math.max(0, finiteOr(safeInput.maintenance, DEFAULT_RANGE_LIMITERS.maintenance)),
    };
};

/**
 * Normalize phase percentage adjustments with clamped bounds.
 * @param phasePercents - Raw phase percentage settings
 * @returns Normalized phase percentages for bulk, cut, and maintenance
 */
export const normalizePhasePercents = (
    phasePercents?: Partial<Record<GoalPhase, unknown>> | null,
): PerPhase<number> => {
    const safeInput = phasePercents || {};
    return {
        bulk: clamp(
            finiteOr(safeInput.bulk, DEFAULT_PHASE_PERCENTS.bulk),
            PHASE_PERCENT_MIN_BULK,
            PHASE_PERCENT_MAX_BULK,
        ),
        cut: clamp(
            finiteOr(safeInput.cut, DEFAULT_PHASE_PERCENTS.cut),
            PHASE_PERCENT_MIN_CUT,
            PHASE_PERCENT_MAX_CUT,
        ),
        maintenance: DEFAULT_PHASE_PERCENTS.maintenance,
    };
};

/**
 * Normalize the protein per kg of each phase: within the allowed range, to
 * one decimal, and the default where nothing usable is stored (#323).
 * @param proteinPerKg - Raw protein settings
 * @returns Protein in g per kg of body weight for bulk, cut and maintenance
 */
export const normalizeProteinPerKg = (
    proteinPerKg?: Partial<Record<GoalPhase, unknown>> | null,
): PerPhase<number> => {
    const safeInput = proteinPerKg || {};
    const read = (phase: GoalPhase): number => {
        const value = clamp(finiteOr(safeInput[phase], PROTEIN_GRAMS_PER_KG[phase]), PROTEIN_PER_KG_MIN, PROTEIN_PER_KG_MAX);
        return Math.round(value * 10) / 10;
    };
    return { bulk: read('bulk'), cut: read('cut'), maintenance: read('maintenance') };
};

/**
 * Normalize all profile settings including goal phase, phase percents, and range limiters.
 * @param settings - Raw profile settings object
 * @returns Profile settings with all values normalized; other fields pass through unchanged
 */
export const normalizeProfileSettings = <T extends RawProfileSettings>(
    settings: T | null | undefined,
): ProfileSettings<T> => {
    const safeSettings = (settings || {}) as T;
    return {
        ...safeSettings,
        goalPhase: normalizeGoalPhase(safeSettings.goalPhase),
        phasePercents: normalizePhasePercents(safeSettings.phasePercents),
        rangeLimiters: normalizeRangeLimiters(safeSettings.rangeLimiters),
        proteinPerKg: normalizeProteinPerKg(safeSettings.proteinPerKg),
    };
};

/**
 * Calculate total daily energy expenditure based on PAL weighting.
 * @param bmr - Basal metabolic rate in kcal
 * @param activities - Hours spent per activity category (must total 24); missing ones use defaults
 * @returns Rounded TDEE value in kcal, or 0 when the hours do not add up to 24
 */
export const calculateTDEE = (bmr: number, activities?: Partial<ActivityHours> | null): number => {
    if (!bmr || bmr <= 0) return 0;

    const {
        sleep = 8,
        sitLie = 0,
        sit = 9,
        sitWalk = 3,
        walkStand = 2,
        stressful = 2,
    } = activities || {};

    const totalHours = sleep + sitLie + sit + sitWalk + walkStand + stressful;
    if (Math.abs(totalHours - 24) > 0.001) return 0;

    const pal = (
        (sleep * ACTIVITY_LEVELS.sleep) +
        (sitLie * ACTIVITY_LEVELS.sitLie) +
        (sit * ACTIVITY_LEVELS.sit) +
        (sitWalk * ACTIVITY_LEVELS.sitWalk) +
        (walkStand * ACTIVITY_LEVELS.walkStand) +
        (stressful * ACTIVITY_LEVELS.stressful)
    ) / 24;

    return Math.round(bmr * pal);
};

/**
 * Calculate target calories based on TDEE, goal phase, and optional adjustment.
 * @param tdee - Total daily energy expenditure in kcal
 * @param goal - Goal phase ('bulk', 'cut', or 'maintenance')
 * @param adjustment - Manual calorie adjustment in kcal
 * @param phasePercents - Phase percentage overrides
 * @returns Target calories, floored at MINIMUM_TARGET_CALORIES
 */
export const calculateTargetCalories = (
    tdee: number,
    goal: string = DEFAULT_GOAL_PHASE,
    adjustment: number | string = 0,
    phasePercents?: Partial<Record<GoalPhase, unknown>> | null,
): number => {
    const normalizedGoal = normalizeGoalPhase(goal);
    const normalizedPercents = normalizePhasePercents(phasePercents);
    const phasePercent = normalizedPercents[normalizedGoal];
    const baseTarget = tdee * (1 + (phasePercent / 100));
    const target = baseTarget + (Number(adjustment) || 0);

    return Math.max(MINIMUM_TARGET_CALORIES, Math.round(target));
};

/**
 * Calculate age in years from a birthday string.
 * @param birthday - Birthday as 'YYYY-MM-DD' (or 'DD.MM.YYYY', as older versions stored it)
 * @returns Current age in years, or 0 without a readable birthday
 */
export const calculateAge = (birthday: string | null | undefined): number => {
    // Read as local midnight, also in the 'DD.MM.YYYY' older versions stored.
    // A full timestamp (older data) is still read the way `new Date()` reads it.
    const birthDate = parseBirthday(birthday) ?? (birthday ? new Date(birthday) : null);
    if (!birthDate || Number.isNaN(birthDate.getTime())) return 0;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
};

/**
 * The macros to eat at least in a day (#318). Protein follows the body weight
 * at the user's g per kg (#323); with a known body fat (#319) it follows the
 * fat-free mass instead, as if the body had the reference body fat, so a
 * leaner body gets a little more. Fat is 1 g per kg of the fat-free mass, or
 * of the weight while the body fat is unknown. Carbs are what the calories leave after
 * those two, so a plan a bit over its protein is not short of carbs: their
 * target is the recommended minimum, or what is left when the calories do not
 * reach it.
 * @param targetCalories - Daily calorie target in kcal
 * @param weightKg - Body weight in kg
 * @param phase - The goal phase
 * @param bodyFatPercent - Body fat in %, or null when it is not known
 * @param proteinPerKg - Protein in g per kg of body weight; the phase's default unless the user set one
 * @returns The least grams of protein, carbs and fat
 */
export const calculateMacros = (
    targetCalories: number,
    weightKg: number,
    phase: GoalPhase,
    bodyFatPercent: number | null = null,
    proteinPerKg: number = PROTEIN_GRAMS_PER_KG[phase],
): MacroTargets => {
    let protein: number;
    let fat: number;
    if (bodyFatPercent === null) {
        protein = Math.round(weightKg * proteinPerKg);
        fat = Math.round(weightKg * FAT_GRAMS_PER_KG);
    } else {
        const leanKg = fatFreeMass(weightKg, bodyFatPercent);
        const referenceWeightKg = leanKg / (1 - REFERENCE_BODY_FAT_PERCENT / 100);
        protein = Math.round(referenceWeightKg * proteinPerKg);
        fat = Math.round(leanKg * FAT_GRAMS_PER_KG);
    }
    const caloriesLeft = targetCalories - protein * CALORIES_PER_GRAM.protein - fat * CALORIES_PER_GRAM.fat;
    const carbsLeft = Math.max(0, Math.floor(caloriesLeft / CALORIES_PER_GRAM.carbs));
    return { protein, carbs: Math.min(MINIMUM_CARBS_GRAMS, carbsLeft), fat };
};

export default {
    calculateBMR,
    calculateTDEE,
    calculateTargetCalories,
    normalizeGoalPhase,
    normalizePhasePercents,
    normalizeProfileSettings,
    calculateAge,
    calculateMacros,
    ACTIVITY_LEVELS,
    DEFAULT_GOAL_PHASE,
    DEFAULT_PHASE_PERCENTS,
    PHASE_PERCENT_MIN,
    PHASE_PERCENT_MAX,
    PHASE_PERCENT_MIN_BULK,
    PHASE_PERCENT_MAX_BULK,
    PHASE_PERCENT_MIN_CUT,
    PHASE_PERCENT_MAX_CUT,
};
