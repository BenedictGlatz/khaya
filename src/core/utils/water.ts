// How much to drink a day (#257, #368). Pure, so the settings and Start work it out alike.
import {
    DEFAULT_WATER_GOAL_GLASSES,
    EXTRA_GLASSES_PER_STRENUOUS_HOUR,
    MAX_COUNTED_STRENUOUS_HOURS,
    MINIMUM_RECOMMENDED_GLASSES,
    STRENUOUS_HOUR_GLASSES_LIMITS,
    WATER_GLASS_ML,
    WATER_GOAL_LIMITS,
    WATER_ML_PER_KG,
} from '@core/constants';

const ML_PER_LITRE = 1000;

/** What the water card does (#527): `track` counts the glasses, `show` only says how much to drink today. */
export type WaterCardMode = 'track' | 'show';

/**
 * Reads what the water card does from storage.
 * @param stored - The stored value, of any shape
 * @returns The mode; `track` for anything unknown or missing
 */
export const normalizeWaterCardMode = (stored: unknown): WaterCardMode => (stored === 'show' ? 'show' : 'track');

/**
 * Keeps a water goal within the limits the settings offer.
 * @param glasses - Any number of glasses
 * @returns A whole number of glasses within {@link WATER_GOAL_LIMITS}
 */
export const clampWaterGoal = (glasses: number): number =>
    Math.min(WATER_GOAL_LIMITS.max, Math.max(WATER_GOAL_LIMITS.min, Math.round(glasses)));

/**
 * The recommended amount to drink on an ordinary day, from the body weight.
 * @param weightKg - Body weight in kg, or null when unknown
 * @returns The amount in whole glasses
 */
export const recommendedWaterGlasses = (weightKg: number | null): number => {
    if (weightKg === null || !Number.isFinite(weightKg) || weightKg <= 0) return DEFAULT_WATER_GOAL_GLASSES;
    const glasses = Math.round((weightKg * WATER_ML_PER_KG) / WATER_GLASS_ML);
    return clampWaterGoal(Math.max(MINIMUM_RECOMMENDED_GLASSES, glasses));
};

/**
 * Keeps what a strenuous hour adds within the limits the settings offer (#438).
 * @param glasses - Any number of glasses
 * @returns A whole number of glasses within {@link STRENUOUS_HOUR_GLASSES_LIMITS}
 */
export const clampGlassesPerHour = (glasses: number): number =>
    Math.min(STRENUOUS_HOUR_GLASSES_LIMITS.max, Math.max(STRENUOUS_HOUR_GLASSES_LIMITS.min, Math.round(glasses)));

/**
 * What a day's activity adds to the water goal (#421).
 * @param strenuousHours - The day's strenuous hours
 * @param glassesPerHour - What each of them adds
 * @returns The extra in whole glasses
 */
export const activityExtraGlasses = (strenuousHours: number, glassesPerHour: number = EXTRA_GLASSES_PER_STRENUOUS_HOUR): number =>
    Math.round(Math.min(MAX_COUNTED_STRENUOUS_HOURS, Math.max(0, strenuousHours)) * glassesPerHour);

/**
 * The goal of one day: the user's own, else the recommended one, and more for a sauna session (#433) or with strenuous hours.
 * @param ownGoal - The goal the user set in glasses, or null to follow the recommendation
 * @param weightKg - Body weight in kg, or null when unknown
 * @param saunaGlasses - What the day's sauna costs in glasses, 0 without one
 * @param strenuousHours - The day's strenuous hours, 0 to leave its activity out
 * @param glassesPerHour - What each of them adds
 * @returns The goal in glasses
 */
export const waterGoalForDay = (
    ownGoal: number | null, weightKg: number | null, saunaGlasses = 0, strenuousHours = 0, glassesPerHour: number = EXTRA_GLASSES_PER_STRENUOUS_HOUR,
): number =>
    (ownGoal ?? recommendedWaterGlasses(weightKg)) + saunaGlasses + activityExtraGlasses(strenuousHours, glassesPerHour);

/**
 * Glasses written in litres, such as "1.75" or "2,0".
 * @param glasses - The number of glasses
 * @param language - The language whose decimal mark to use
 * @returns The litres without a unit
 */
export const formatLitres = (glasses: number, language: string): string =>
    ((glasses * WATER_GLASS_ML) / ML_PER_LITRE).toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 2 });
