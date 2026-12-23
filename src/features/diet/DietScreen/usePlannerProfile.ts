import { useCallback, useState } from 'react';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { loadUserProfile, getLatestWeight, loadAllDishes, loadAllIngredients, loadWeightHistory, loadDayActivities } from '@core/storage';
import type { Dish, ISODate, Ingredient, UserProfile } from '@core/storage/types';
import { FALLBACK_TARGETS, activeRefeedDays, currentBodyFat, dailyTargets, normalizeProfileSettings } from '@core/calculations';
import type { DailyTargets, DayActivity } from '@core/calculations';
import { createLogger } from '@core/logger';
import { DEFAULT_WEEK_START_DAY, toLocalISODate, toWeekStartDay } from '@core/utils/dates';

const logger = createLogger('usePlannerProfile');

/** What {@link usePlannerProfile} hands the planner. */
export interface PlannerProfile {
    /** The weekday planner weeks start on, 0 = Sunday. */
    weekStartDay: number;
    /** A day's targets in the current goal phase; they differ with the day's activity (#401). */
    targetsOn: (date: ISODate) => DailyTargets;
    /** The cut's refeed days (#446), taken and planned. */
    refeedDays: ISODate[];
    /** How far off the calorie target still counts as a hit, in kcal. */
    calorieTolerance: number;
    /** Every dish, for the dish picker. */
    dishes: Dish[];
    /** Every ingredient, for tuning a planned dish. */
    ingredients: Ingredient[];
}

interface LoadedProfile {
    profile: UserProfile | null;
    weight: number | null;
    /** Body fat in % (#319), or null when there is no recent one. */
    bodyFat: number | null;
    dishes: Dish[];
    ingredients: Ingredient[];
    /** What the user changed about days' activity. */
    activities: Partial<Record<ISODate, DayActivity>>;
}

/**
 * The parts of the profile the planner needs: the first weekday, the targets
 * and their tolerance, plus the dishes to pick from and the ingredients to tune them with. Reloaded each time the
 * planner comes into focus, so changes in the settings apply at once.
 * @returns The settings, targets and dishes
 */
export const usePlannerProfile = (): PlannerProfile => {
    const [loaded, setLoaded] = useState<LoadedProfile>({ profile: null, weight: null, bodyFat: null, dishes: [], ingredients: [], activities: {} });

    useLoadWhenShown(
        useCallback(() => {
            let isActive = true;
            const load = async (): Promise<void> => {
                const [profile, latest, history, dishes, ingredients, activities] = await Promise.all([
                    loadUserProfile(), getLatestWeight(), loadWeightHistory(), loadAllDishes(), loadAllIngredients(), loadDayActivities(),
                ]);
                // The latest weigh-in wins: the profile's weight is the one given at setup.
                const weight = latest?.weight ?? profile?.weight ?? null;
                const bodyFat = currentBodyFat(history, toLocalISODate(new Date()));
                if (isActive) setLoaded({ profile, weight, bodyFat, dishes, ingredients, activities });
            };
            load().catch(error => logger.error('Failed to load the planner profile:', error));
            return () => {
                isActive = false;
            };
        }, []),
    );

    const { profile, weight, bodyFat, dishes, ingredients, activities } = loaded;
    const settings = normalizeProfileSettings(profile?.settings);
    const targetsOn = (date: ISODate): DailyTargets =>
        (profile ? dailyTargets(profile, weight, settings.goalPhase, bodyFat, { date, ...activities[date] }) : { ...FALLBACK_TARGETS });

    return {
        weekStartDay: profile ? toWeekStartDay(settings.weekStartDay) : DEFAULT_WEEK_START_DAY,
        targetsOn,
        refeedDays: activeRefeedDays(settings),
        calorieTolerance: settings.rangeLimiters[settings.goalPhase],
        dishes,
        ingredients,
    };
};
