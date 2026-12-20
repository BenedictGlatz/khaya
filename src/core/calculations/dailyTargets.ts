/**
 * The day's calorie and macro targets for a profile, a body weight and a goal
 * phase: the whole calculation chain in one call, shared by the dashboard and
 * the meal planner.
 */
import {
    calculateAge,
    calculateBMR,
    calculateMacros,
    calculateTDEE,
    calculateTargetCalories,
    normalizeProfileSettings,
} from './calculations';
import type { GoalPhase } from './calculations';
import type { UserProfile } from '@core/storage/types';

/** The day's calorie target in kcal, and the least grams of each macro to eat (#318). */
export interface DailyTargets {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

/** Shown until the profile is complete enough to work out real targets. */
export const FALLBACK_TARGETS: Readonly<DailyTargets> = Object.freeze({ calories: 2500, protein: 140, carbs: 130, fat: 60 });

/** Age assumed when the profile has no birthday, so a missing date does not zero the targets. */
export const FALLBACK_AGE = 25;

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
    return { calories, ...calculateMacros(calories, weight, phase) };
};
