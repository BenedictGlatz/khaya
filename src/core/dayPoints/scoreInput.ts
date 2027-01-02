// Turns what is stored into what the score of a day is worked out from (#564). Pure: dayPoints.ts reads the storage.
import { calculateAge, micronutrientMeals, summarizeMicronutrients, summarizeSugarFibre } from '@core/calculations';
import type { DayTargets, Nutrition } from '@core/calculations';
import { DAYS_PER_WEEK } from '@core/constants';
import { RECOMMENDED_SLEEP_HOURS, SLEEP_SCORE_DAYS, WATER_COUNTS_FROM } from '@core/constants/dayScore';
import { ADULT_AGE } from '@core/constants/micronutrients';
import { trainingRegularity } from '@core/score';
import type { DayScoreInput, MovementDay, Nights, WaterDay } from '@core/score';
import type { DailyData, DayMealPlan, Dish, ISODate, Ingredient, UserProfile } from '@core/storage/types';
import type { PlanVersion, Workout } from '@core/training';
import { alcoholFactor, readAlcoholDay } from '@core/utils/alcohol';
import { isMissed } from '@core/utils/assumedCards';
import { weekdayOf } from '@core/utils/weekdays';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { HEART_DAYS, heartShare, heartSummary, readHeartDay } from '@core/utils/heart';
import { homeCardGroup } from '@core/utils/homeCards';
import type { HomeCardKey, HomeCards } from '@core/utils/homeCards';
import { illDaysOf } from '@core/utils/illDays';
import { assumedNight, nightOf, readSleepDay } from '@core/utils/sleep';
import { NO_STEPS, readStepsDay } from '@core/utils/steps';
import type { StepsDay } from '@core/utils/steps';
import { readTick, tickState } from '@core/utils/tickCards';
import type { TickCardKey } from '@core/utils/tickCards';

/** What the scores of all days go by. */
export interface ScoreSources {
    profile: UserProfile | null;
    /** Every day's tracking data. */
    days: Readonly<Record<ISODate, DailyData>>;
    cards: HomeCards;
    stepsGoal: number;
    /** The usual goal in glasses, without what sport and the sauna add: who drinks that much has all the points. */
    waterGoal: number;
    /** The weekly sauna days, 0 = Sunday. */
    saunaWeekdays: readonly number[];
    /** The usual bedtime as 'HH:MM', or null. */
    bedtime: string | null;
    planHistory: readonly PlanVersion[];
    workouts: readonly Workout[];
    dishes: readonly Dish[];
    ingredients: readonly Ingredient[];
}

/** What only one day goes by. */
export interface DaySources {
    targets: DayTargets;
    plan: DayMealPlan;
    /** What the day's meals add up to, as planned and as ticked off. */
    planned: Nutrition;
    consumed: Nutrition;
}

// Kept by the points themselves, so it is no entry of the user.
const OWN_FIELDS: readonly string[] = ['missedPoints', 'scoreParts'];

const daysUpTo = (date: ISODate, count: number): ISODate[] =>
    Array.from({ length: count }, (_unused, back) => toLocalISODate(addDays(fromLocalISODate(date), -back)));

/**
 * What the score of a day is worked out from. A passive card gives what it assumes, also while it is hidden, and a measured
 * value always comes first (ADR 0083).
 * @param date - The day
 * @param sources - What all days go by
 * @param day - The day's meals and targets
 * @returns The input of `dayScore`
 */
export const scoreInput = (date: ISODate, sources: ScoreSources, day: DaySources): DayScoreInput => {
    const { profile, days, cards, stepsGoal, waterGoal, saunaWeekdays, bedtime, planHistory, workouts, dishes, ingredients } = sources;
    const tracked = days[date];
    const isPassive = (card: HomeCardKey): boolean => homeCardGroup(cards, card) === 'passive';
    const isShown = (card: HomeCardKey): boolean => !cards.hidden.includes(card);
    const age = calculateAge(profile?.birthday) || null;

    const knownSteps = readStepsDay(tracked);
    const areStepsAssumed = knownSteps.steps === 0 && knownSteps.cyclingMinutes === 0 && isPassive('steps') && !isMissed(tracked, 'steps');
    const steps: StepsDay = areStepsAssumed ? { ...NO_STEPS, steps: stepsGoal } : knownSteps;
    const isWaterAssumed = isPassive('water') && !isMissed(tracked, 'water');
    // Nobody counts the glasses of a passive card (ADR 0083). With its tick taken away they may have said how many it was.
    const waterOf = (): WaterDay | null => {
        if (date < WATER_COUNTS_FROM) return null;
        const glasses = typeof tracked?.waterGlasses === 'number' ? Math.max(0, tracked.waterGlasses) : 0;
        if (!isPassive('water')) return { glasses, goal: waterGoal };
        if (isWaterAssumed) return { glasses: waterGoal, goal: waterGoal };
        return { glasses: glasses > 0 ? glasses : null, goal: waterGoal };
    };
    const hasSauna = typeof tracked?.saunaDay === 'boolean' ? tracked.saunaDay : isPassive('sauna') && saunaWeekdays.includes(weekdayOf(date));
    const movement: MovementDay = { planHistory, workouts, illDays: illDaysOf(days), steps, stepsGoal };

    // Who ticks off only at the end of the week has said that the plan counts (#245).
    const countsPlanned = profile?.settings.startCountsPlanned === true;
    const eatenPlan = Object.fromEntries(Object.entries(day.plan)
        .map(([slot, meals]) => [slot, countsPlanned ? meals : meals.filter(meal => meal.consumedAt !== null)]));

    const usualNight = bedtime !== null && isPassive('sleep')
        ? assumedNight(bedtime, RECOMMENDED_SLEEP_HOURS[age !== null && age < ADULT_AGE ? 'minor' : 'adult'].min) : null;
    const nights: Nights = Object.fromEntries(daysUpTo(date, SLEEP_SCORE_DAYS).map(night => [night, nightOf(readSleepDay(days[night])) ?? usualNight]));

    const heartDays = Object.fromEntries(daysUpTo(date, HEART_DAYS).map(back => [back, readHeartDay(days[back])]));
    const isTrainingRegular = trainingRegularity(date, movement)?.isRegular ?? false;
    const isTicked = (card: TickCardKey): boolean => ['done', 'assumed'].includes(tickState(readTick(tracked, card), isPassive(card)));

    return {
        date,
        person: { gender: profile?.gender ?? null, age },
        movement,
        food: {
            eaten: countsPlanned ? day.planned : day.consumed,
            targets: day.targets,
            sugarFibre: summarizeSugarFibre([eatenPlan], dishes, ingredients),
            micronutrients: summarizeMicronutrients([micronutrientMeals(eatenPlan)], dishes, ingredients),
        },
        nights: isShown('sleep') || usualNight ? nights : null,
        heart: isShown('heart') ? heartShare(heartSummary(heartDays, date).level, isTrainingRegular) : null,
        contacts: isTicked('contacts') ? 1 : 0,
        water: waterOf(),
        hasSauna,
        hasSmoked: readTick(tracked, 'smoking') === false,
        alcoholFactor: alcoholFactor(daysUpTo(date, DAYS_PER_WEEK).reverse().map(back => readAlcoholDay(days[back]))),
        hasEntries: Object.keys(tracked ?? {}).some(field => !OWN_FIELDS.includes(field))
            || Object.values(eatenPlan).some(meals => meals.length > 0)
            || workouts.some(workout => workout.date === date && workout.endedAt !== null),
        assumed: { steps: areStepsAssumed, water: isWaterAssumed },
    };
};
