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
    normalizeProfileSettings,
} from './calculations';
import type { GoalPhase } from './calculations';
import { activityHoursFor } from './activityWeek';
import type { AverageDay, TargetDay } from './activityWeek';
import { calculateKatchMcArdleBMR, fatFreeMass } from './bodyFat';
import { phaseTargetCalories, runningOwnPace } from './ownGoal';
import { normalizeSmartTracker, trackerKcal } from './smartTracker';
import { activeRefeedDays } from './refeed';
import { CALORIES_PER_GRAM } from '@core/constants';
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
 * The average of several days' targets, for a week whose days differ (#401).
 * @param days - Each day's targets
 * @returns Their average in whole numbers, or {@link FALLBACK_TARGETS} without any day
 */
export const averageTargets = (days: readonly DailyTargets[]): DailyTargets => {
    if (days.length === 0) return { ...FALLBACK_TARGETS };
    const averageOf = (key: keyof DailyTargets): number => Math.round(days.reduce((sum, day) => sum + day[key], 0) / days.length);
    return { calories: averageOf('calories'), protein: averageOf('protein'), carbs: averageOf('carbs'), fat: averageOf('fat') };
};

/**
 * The user's total daily energy expenditure.
 * @param profile - The stored profile, or null before setup
 * @param weight - Current body weight in kg, or null when unknown
 * @param bodyFatPercent - The current body fat in % (#319), or null when it is not known
 * @param day - The day to work it out for (#401); null for the average day of the week, or that of a training rhythm
 * @returns kcal a day, or 0 while the profile or weight is missing
 */
export const profileTdee = (
    profile: UserProfile | null,
    weight: number | null,
    bodyFatPercent: number | null,
    day: TargetDay | AverageDay | null = null,
): number => {
    if (!profile || !weight || !profile.height) return 0;
    // With a known body fat the BMR comes from the fat-free mass (Katch–McArdle), else from
    // weight, height, age and gender (Harris–Benedict).
    const age = calculateAge(profile.birthday) || FALLBACK_AGE;
    const bmr = bodyFatPercent === null
        ? calculateBMR(weight, profile.height, age, profile.gender ?? 'M')
        : calculateKatchMcArdleBMR(fatFreeMass(weight, bodyFatPercent));
    return calculateTDEE(bmr, activityHoursFor(profile, day));
};

/**
 * The day's targets for a phase. On a refeed day of a cut (#446) they are the day's TDEE, the
 * kcal above the cut as carbs.
 * @param profile - The stored profile, or null before setup
 * @param weight - Current body weight in kg, or null when unknown
 * @param phase - The goal phase the user is in
 * @param bodyFatPercent - The current body fat in % (#319), or null when it is not known
 * @param day - The day they are for (#401); null for the average day of the week, or that of a training rhythm
 * @returns The targets, or {@link FALLBACK_TARGETS} while the profile or weight is missing
 */
export const dailyTargets = (
    profile: UserProfile | null,
    weight: number | null,
    phase: GoalPhase,
    bodyFatPercent: number | null = null,
    day: TargetDay | AverageDay | null = null,
): DailyTargets => {
    const tdee = profileTdee(profile, weight, bodyFatPercent, day);
    if (!profile || !weight || tdee <= 0) return { ...FALLBACK_TARGETS };

    const settings = normalizeProfileSettings(profile.settings);
    const calories = phaseTargetCalories({
        tdee, phase, phasePercents: settings.phasePercents,
        // The running phase may have a goal of its own (#611); another phase goes by the general percentage.
        own: phase === settings.goalPhase ? runningOwnPace(settings) : null,
        manualOffset: profile.kcalAdjustment ?? 0,
        // The smart tracker's change (#316) comes on top; the 1200 kcal floor applies to all of it.
        trackerKcal: trackerKcal(normalizeSmartTracker(settings.smartTracker), phase),
    });
    const targets = { calories, ...calculateMacros(calories, weight, phase, bodyFatPercent, settings.proteinPerKg[phase]) };
    if (phase !== 'cut' || !day || !('date' in day) || !activeRefeedDays(settings).includes(day.date)) return targets;
    const extra = Math.max(0, Math.round(tdee + (profile.kcalAdjustment ?? 0)) - calories);
    return { ...targets, calories: calories + extra, carbs: targets.carbs + Math.floor(extra / CALORIES_PER_GRAM.carbs) };
};
