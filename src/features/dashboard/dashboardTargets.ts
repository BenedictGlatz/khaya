/**
 * What the dashboard shows above the fold, worked out without React: the
 * greeting for the time of day and the day's calorie and macro targets.
 */
import {
    calculateAge,
    calculateBMR,
    calculateMacros,
    calculateTDEE,
    calculateTargetCalories,
    normalizeProfileSettings,
} from '@core/calculations';
import type { GoalPhase } from '@core/calculations';
import type { UserProfile } from '@core/storage/types';

/** The day's calorie target in kcal and macro targets in grams. */
export interface DailyTargets {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

/** Shown until the profile is complete enough to work out real targets. */
export const FALLBACK_TARGETS: Readonly<DailyTargets> = Object.freeze({ calories: 2500, protein: 140, carbs: 220, fat: 55 });

/** Age assumed when the profile has no birthday, so a missing date does not zero the targets. */
export const FALLBACK_AGE = 25;

// Hours of the day at which the greeting changes.
const AFTERNOON_STARTS_AT_HOUR = 12;
const EVENING_STARTS_AT_HOUR = 18;

/** Translation key of each greeting. */
export type GreetingKey = 'goodMorning' | 'goodAfternoon' | 'goodEvening';

/**
 * The greeting for an hour of the day.
 * @param hour - 0 to 23
 * @returns Morning before noon, afternoon until six, evening after
 */
export const greetingKey = (hour: number): GreetingKey => {
    if (hour < AFTERNOON_STARTS_AT_HOUR) return 'goodMorning';
    if (hour < EVENING_STARTS_AT_HOUR) return 'goodAfternoon';
    return 'goodEvening';
};

/**
 * The day's targets for a phase.
 * @param profile - The stored profile, or null before setup
 * @param weight - Current body weight in kg, or null when unknown
 * @param phase - The goal phase the user is in
 * @returns The targets, or {@link FALLBACK_TARGETS} while the profile or weight is missing
 */
export const dailyTargets = (profile: UserProfile | null, weight: number | null, phase: GoalPhase): DailyTargets => {
    if (!profile || !weight || !profile.height) return { ...FALLBACK_TARGETS };

    const age = calculateAge(profile.birthday) || FALLBACK_AGE;
    const bmr = calculateBMR(weight, profile.height, age, profile.gender ?? 'M');
    const tdee = calculateTDEE(bmr, profile.activities);
    if (tdee <= 0) return { ...FALLBACK_TARGETS };

    const settings = normalizeProfileSettings(profile.settings);
    const calories = calculateTargetCalories(tdee, phase, profile.kcalAdjustment ?? 0, settings.phasePercents);
    return { calories, ...calculateMacros(calories) };
};
