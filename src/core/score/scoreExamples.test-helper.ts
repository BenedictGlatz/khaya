// Example days for the tests of the score (#564): one good day, which each test changes where it matters.
import type { DailyTargets, MicronutrientSum, MicronutrientSummary, SugarFibreSummary } from '@core/calculations';
import { MICRONUTRIENTS, MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import type { MicronutrientKey } from '@core/constants/micronutrients';
import { withPlanVersion } from '@core/training';
import type { PlanVersion, TrainingSplit, Workout } from '@core/training';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { SleepNight } from '@core/utils/sleep';
import type { DayScoreInput } from './dayScore';
import type { FoodDay } from './foodScore';
import type { ScoreKey, ScorePart } from './scoreParts';

// A Wednesday, on which the example plan trains.
export const TRAINING_DAY = '2026-12-16';
// The Thursday after it, a rest day.
export const REST_DAY = '2026-12-17';

/**
 * A day some days earlier.
 * @param date - The day it is counted from
 * @param days - How many days earlier
 * @returns The date
 */
export const daysBefore = (date: string, days: number): string => toLocalISODate(addDays(fromLocalISODate(date), -days));

/**
 * A plan with one training on each of some weekdays.
 * @param from - The day it came into use
 * @param weekdays - The weekdays, 0 = Sunday
 * @returns Its history
 */
export const planSince = (from: string, weekdays: number[]): readonly PlanVersion[] => {
    const split: TrainingSplit = { id: 's', name: 'Mine', createdAt: '', days: [{ id: 'd', name: 'D', exercises: [], weekdays }] };
    return withPlanVersion([], split, from);
};

/**
 * A finished workout of that plan.
 * @param date - Its day
 * @param id - Its id, for two on one day
 * @returns The workout
 */
export const workoutOn = (date: string, id = date): Workout =>
    ({ id, date, startedAt: '', endedAt: 'then', dayId: 'd', dayName: 'D', exercises: [] });

// Monday, Wednesday and Friday, long enough to be judged.
export const PLAN = planSince('2026-10-01', [1, 3, 5]);

/**
 * Every planned workout of the four weeks up to a day.
 * @param date - The last day
 * @returns The workouts, the latest first
 */
export const allWorkouts = (date: string): Workout[] =>
    Array.from({ length: 28 }, (_, ago) => daysBefore(date, ago))
        .filter(day => [1, 3, 5].includes(fromLocalISODate(day).getDay()))
        .map(day => workoutOn(day));

/**
 * The same night on each of the last seven days.
 * @param date - The last day
 * @param night - The night
 * @returns The nights by day
 */
export const sameNights = (date: string, night: SleepNight): Record<string, SleepNight> =>
    Object.fromEntries(Array.from({ length: 7 }, (_, ago) => [daysBefore(date, ago), night]));

export const TARGETS: DailyTargets = { calories: 2400, protein: 150, carbs: 130, fat: 75 };

/**
 * Sugar and fibre of a day's meals.
 * @param sugar - In g, or null for unknown
 * @param fibre - In g, or null for unknown
 * @param mealsWithoutValue - How many meals miss from both sums
 * @returns The summary
 */
export const sugarFibreOf = (sugar: number | null, fibre: number | null, mealsWithoutValue = 0): SugarFibreSummary => ({
    sums: {
        sugar: { amount: sugar, hasEstimate: false, mealsWithoutValue },
        fibre: { amount: fibre, hasEstimate: false, mealsWithoutValue },
    },
    mealCount: 4,
});

/**
 * Every vitamin and mineral at the same share of the men's reference amount.
 * @param share - The share, or null for unknown
 * @param change - What differs for single ones
 * @returns The summary
 */
export const micronutrientsAt = (share: number | null, change: Partial<Record<MicronutrientKey, Partial<MicronutrientSum>>> = {}): MicronutrientSummary => {
    const nutrients = {} as Record<MicronutrientKey, MicronutrientSum>;
    for (const key of MICRONUTRIENT_KEYS) {
        const food = share === null ? null : MICRONUTRIENTS[key].reference.men * share;
        nutrients[key] = { food, supplements: null, hasEstimate: true, withoutValue: share === null ? 5 : 0, ...change[key] };
    }
    return { nutrients, ingredientCount: 5, mealsWithoutRecipe: 0, dayCount: 1 };
};

export const GOOD_FOOD: FoodDay = {
    eaten: { calories: 2350, protein: 155, carbs: 260, fat: 78 },
    targets: TARGETS,
    sugarFibre: sugarFibreOf(60, 34),
    micronutrients: micronutrientsAt(1),
};

// A day without a ticked-off meal.
export const NO_FOOD: FoodDay = {
    eaten: { calories: 0, protein: 0, carbs: 0, fat: 0 },
    targets: TARGETS,
    sugarFibre: { ...sugarFibreOf(null, null), mealCount: 0 },
    micronutrients: micronutrientsAt(null),
};

/**
 * A day with everything reached and every card on.
 * @param date - The day
 * @returns What its score is worked out from
 */
export const goodDay = (date: string = TRAINING_DAY): DayScoreInput => ({
    date,
    person: { gender: 'M', age: 30 },
    movement: { planHistory: PLAN, workouts: allWorkouts(date), steps: { steps: 9000, cyclingMinutes: 0 }, stepsGoal: 8000 },
    food: GOOD_FOOD,
    nights: sameNights(date, { asleep: '23:00', awake: '07:00' }),
    heart: 1,
    contacts: 1,
    water: { glasses: 10, goal: 10 },
    hasSauna: false,
    hasSmoked: false,
    alcoholFactor: 1,
});

/**
 * One part of a score, wherever it stands.
 * @param parts - The score's parts
 * @param key - The part looked for
 * @returns The part
 */
export const partOf = (parts: readonly ScorePart[], key: ScoreKey): ScorePart => {
    const all = (list: readonly ScorePart[]): ScorePart[] => list.flatMap(part => [part, ...all(part.parts)]);
    const found = all(parts).find(part => part.key === key);
    if (!found) throw new Error(`The score has no part ${key}`);
    return found;
};
