import { useCallback, useState } from 'react';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { loadUserProfile, getLatestWeight, loadAllDishes } from '@core/storage';
import type { Dish, UserProfile } from '@core/storage/types';
import { FALLBACK_TARGETS, dailyTargets, normalizeProfileSettings } from '@core/calculations';
import type { DailyTargets } from '@core/calculations';
import { createLogger } from '@core/logger';
import { DEFAULT_WEEK_START_DAY, toWeekStartDay } from '@core/utils/dates';

const logger = createLogger('usePlannerProfile');

/** What {@link usePlannerProfile} hands the planner. */
export interface PlannerProfile {
    /** The weekday planner weeks start on, 0 = Sunday. */
    weekStartDay: number;
    /** The day's targets in the current goal phase. */
    targets: DailyTargets;
    /** How far off the calorie target still counts as a hit, in kcal. */
    calorieTolerance: number;
    /** Every dish, for the dish picker. */
    dishes: Dish[];
}

interface LoadedProfile {
    profile: UserProfile | null;
    weight: number | null;
    dishes: Dish[];
}

/**
 * The parts of the profile the planner needs: the first weekday, the targets
 * and their tolerance, plus the dishes to pick from. Reloaded each time the
 * planner comes into focus, so changes in the settings apply at once.
 * @returns The settings, targets and dishes
 */
export const usePlannerProfile = (): PlannerProfile => {
    const [loaded, setLoaded] = useState<LoadedProfile>({ profile: null, weight: null, dishes: [] });

    useLoadWhenShown(
        useCallback(() => {
            let isActive = true;
            const load = async (): Promise<void> => {
                const [profile, latest, dishes] = await Promise.all([loadUserProfile(), getLatestWeight(), loadAllDishes()]);
                // The latest weigh-in wins: the profile's weight is the one given at setup.
                if (isActive) setLoaded({ profile, weight: latest?.weight ?? profile?.weight ?? null, dishes });
            };
            load().catch(error => logger.error('Failed to load the planner profile:', error));
            return () => {
                isActive = false;
            };
        }, []),
    );

    const { profile, weight, dishes } = loaded;
    const settings = normalizeProfileSettings(profile?.settings);
    const targets = profile ? dailyTargets(profile, weight, settings.goalPhase) : { ...FALLBACK_TARGETS };

    return {
        weekStartDay: profile ? toWeekStartDay(settings.weekStartDay) : DEFAULT_WEEK_START_DAY,
        targets,
        calorieTolerance: settings.rangeLimiters[settings.goalPhase],
        dishes,
    };
};
