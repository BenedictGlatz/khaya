import { useCallback, useState } from 'react';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { loadUserProfile, getLatestWeight, loadAllDishes, loadAllIngredients, loadWeightHistory, loadDayActivities, loadDayTargets, loadRhythmDays } from '@core/storage';
import type { Dish, ISODate, Ingredient, UserProfile, WeightHistory } from '@core/storage/types';
import { FALLBACK_TARGETS, activeRefeedDays, calculateAge, currentBodyFat, dailyTargets, normalizeProfileSettings, profileOnDay } from '@core/calculations';
import type { DailyTargets, DayActivity, GoalPhase, KeptTargets, ReferencePerson } from '@core/calculations';
import type { RhythmDays } from '@core/training';
import { createLogger } from '@core/logger';
import { DEFAULT_WEEK_START_DAY, toLocalISODate, toWeekStartDay } from '@core/utils/dates';

const logger = createLogger('usePlannerProfile');

/** What {@link usePlannerProfile} hands the planner. */
export interface PlannerProfile {
    /** The weekday planner weeks start on, 0 = Sunday. */
    weekStartDay: number;
    /** A day's targets: a past day's as they were then (ADR 0058), else those of the phase that runs then (#637) and the day's activity (#401). */
    targetsOn: (date: ISODate) => DailyTargets;
    /** The cut's refeed days (#446), taken and planned. */
    refeedDays: ISODate[];
    /** How far off a day's calorie target still counts as a hit, in kcal; it goes with the day's phase. */
    calorieToleranceOn: (date: ISODate) => number;
    /** Every dish, for the dish picker. */
    dishes: Dish[];
    /** Every ingredient, for tuning a planned dish. */
    ingredients: Ingredient[];
    /** Sex and age, which the reference amounts of vitamins and minerals go by (#528). */
    person: ReferencePerson;
}

interface LoadedProfile {
    profile: UserProfile | null;
    weight: number | null;
    history: WeightHistory;
    /** Body fat in % (#319), or null when there is no recent one. */
    bodyFat: number | null;
    dishes: Dish[];
    ingredients: Ingredient[];
    /** What the user changed about days' activity. */
    activities: Partial<Record<ISODate, DayActivity>>;
    keptTargets: KeptTargets;
    /** The days of the training plan's rhythm, or null without one. */
    rhythm: RhythmDays | null;
}

/**
 * The parts of the profile the planner needs: the first weekday, the targets
 * and their tolerance, plus the dishes to pick from and the ingredients to tune them with. Reloaded each time the
 * planner comes into focus, so changes in the settings apply at once.
 * @returns The settings, targets and dishes
 */
export const usePlannerProfile = (): PlannerProfile => {
    const [loaded, setLoaded] = useState<LoadedProfile>({ profile: null, weight: null, history: {}, bodyFat: null, dishes: [], ingredients: [], activities: {}, keptTargets: {}, rhythm: null });

    useLoadWhenShown(
        useCallback(() => {
            let isActive = true;
            const load = async (): Promise<void> => {
                const [profile, latest, history, dishes, ingredients, activities, keptTargets, rhythm] = await Promise.all([
                    loadUserProfile(), getLatestWeight(), loadWeightHistory(), loadAllDishes(), loadAllIngredients(), loadDayActivities(), loadDayTargets(), loadRhythmDays(),
                ]);
                // The latest weigh-in wins: the profile's weight is the one given at setup.
                const weight = latest?.weight ?? profile?.weight ?? null;
                const bodyFat = currentBodyFat(history, toLocalISODate(new Date()));
                if (isActive) setLoaded({ profile, weight, history, bodyFat, dishes, ingredients, activities, keptTargets, rhythm });
            };
            load().catch(error => logger.error('Failed to load the planner profile:', error));
            return () => {
                isActive = false;
            };
        }, []),
    );

    const { profile, weight, history, bodyFat, dishes, ingredients, activities, keptTargets, rhythm } = loaded;
    const settings = normalizeProfileSettings(profile?.settings);
    const today = toLocalISODate(new Date());
    const keptOn = (date: ISODate): KeptTargets[ISODate] => (date < today ? keptTargets[date] : undefined);
    // A day to come may lie in a phase planned after this one.
    const phaseOn = (date: ISODate): GoalPhase => normalizeProfileSettings(profile && profileOnDay(profile, date, history).settings).goalPhase;
    const targetsOn = (date: ISODate): DailyTargets => {
        const kept = keptOn(date);
        if (kept) return kept;
        if (!profile) return { ...FALLBACK_TARGETS };
        return dailyTargets(profileOnDay(profile, date, history), weight, phaseOn(date), bodyFat, { date, planned: rhythm?.typeOn(date), ...activities[date] });
    };

    return {
        weekStartDay: profile ? toWeekStartDay(settings.weekStartDay) : DEFAULT_WEEK_START_DAY,
        targetsOn,
        refeedDays: activeRefeedDays(settings),
        calorieToleranceOn: date => settings.rangeLimiters[keptOn(date)?.phase ?? phaseOn(date)],
        dishes,
        ingredients,
        // An unreadable birthday gives the age 0, which means unknown here.
        person: { gender: profile?.gender ?? null, age: calculateAge(profile?.birthday) || null },
    };
};
