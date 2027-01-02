// The points for food (#564): how near the meals ticked off came to the day's targets.
import { micronutrientStanding, sugarFibreTargets } from '@core/calculations';
import type { DailyTargets, MicronutrientSummary, Nutrition, ReferencePerson, SugarFibreSummary } from '@core/calculations';
import { MINIMUM_TARGET_CALORIES } from '@core/constants';
import { ENERGY_TOLERANCE, ENERGY_ZERO_DEVIATION, MACRO_FULL_SHARE, SUGAR_ZERO_FACTOR } from '@core/constants/dayScore';
import { ADULT_AGE, LOW_SHARE_OF_REFERENCE, MICRONUTRIENT_KEYS } from '@core/constants/micronutrients';
import { clampShare, shareBetween } from './scoreParts';
import type { PartResult } from './scoreParts';

/** What the points for food are worked out from. Everything is about the meals ticked off, never about planned ones. */
export interface FoodDay {
    /** What the eaten meals add up to. */
    eaten: Pick<Nutrition, 'calories' | 'protein' | 'carbs' | 'fat'>;
    /** The targets the day had (ADR 0058). */
    targets: DailyTargets;
    /** See `sumSugarFibre`, for this day alone. */
    sugarFibre: SugarFibreSummary;
    /** See `summarizeMicronutrients`, for this day alone. */
    micronutrients: MicronutrientSummary;
}

/**
 * How near the energy came to its target.
 * @param calories - What was eaten, in kcal
 * @param target - The day's target in kcal
 * @param isMinor - Whether the person is under 18; growing needs energy, so eating more than the target then costs nothing
 * @returns 0 to 1; never everything below the least the app recommends to anybody
 */
export const energyShare = (calories: number, target: number, isMinor: boolean): number => {
    if (calories >= target) {
        return isMinor ? 1 : shareBetween(calories, target * (1 + ENERGY_TOLERANCE), target * (1 + ENERGY_ZERO_DEVIATION));
    }
    const enough = Math.max(target * (1 - ENERGY_TOLERANCE), Math.min(target, MINIMUM_TARGET_CALORIES));
    return shareBetween(calories, enough, target * (1 - ENERGY_ZERO_DEVIATION));
};

// The macro targets are minimums (ADR 0029). More than that costs nothing here: too much of it shows in the energy.
const macroShare = (grams: number, minimum: number): number => (minimum > 0 ? clampShare(grams / (minimum * MACRO_FULL_SHARE)) : 1);

// A sum with something missing from it only counts where the missing part could not turn the result to the better.
const sugarShare = ({ sums }: SugarFibreSummary, limit: number): number | null => {
    const { amount, mealsWithoutValue } = sums.sugar;
    if (amount === null || (mealsWithoutValue > 0 && amount <= limit)) return null;
    return shareBetween(amount, limit, limit * SUGAR_ZERO_FACTOR);
};

const fibreShare = ({ sums }: SugarFibreSummary, minimum: number): number | null => {
    const { amount, mealsWithoutValue } = sums.fibre;
    if (amount === null || (mealsWithoutValue > 0 && amount < minimum)) return null;
    return clampShare(amount / minimum);
};

/**
 * How well the day covers the vitamins and minerals, as the average of those that can be judged.
 * @param summary - What the eaten meals hold
 * @param person - Sex and age
 * @returns 0 to 1; one above its upper limit gives nothing. Null when none can be judged, as for minors
 */
export const micronutrientShare = (summary: MicronutrientSummary, person: ReferencePerson): number | null => {
    const shares: number[] = [];
    for (const key of MICRONUTRIENT_KEYS) {
        const sum = summary.nutrients[key];
        const { amount, reference, isLow, passedLimit } = micronutrientStanding(key, sum, person);
        if (amount === null || reference === null) continue;
        const isComplete = sum.withoutValue === 0 && summary.mealsWithoutRecipe === 0;
        if (passedLimit) shares.push(0);
        else if (!isLow) shares.push(1);
        else if (isComplete) shares.push(amount / (reference * LOW_SHARE_OF_REFERENCE));
    }
    return shares.length > 0 ? shares.reduce((total, share) => total + share, 0) / shares.length : null;
};

/**
 * What is known about a day's food. Energy, protein, fat and carbohydrates are always counted, so a day without a
 * ticked-off meal reaches nothing.
 * @param food - What was eaten, and the targets
 * @param person - Sex and age
 * @param water - How much of the water above the foundation was drunk, 0 to 1, or null when it is not counted
 * @returns The part and what it consists of
 */
export const foodResult = ({ eaten, targets, sugarFibre, micronutrients }: FoodDay, person: ReferencePerson, water: number | null = null): PartResult => {
    const isMinor = person.age !== null && person.age < ADULT_AGE;
    const energy = energyShare(eaten.calories, targets.calories, isMinor);
    // Staying below the sugar limit is no merit for who hardly eats, nor are vitamins from pills alone.
    const eatenEnough = eaten.calories < targets.calories ? energy : 1;
    const ifEaten = (share: number | null): number | null => (share === null ? null : share * eatenEnough);
    const limits = sugarFibreTargets(targets.calories, person.age);
    return {
        key: 'food',
        parts: [
            { key: 'energy', share: energy },
            { key: 'water', share: water },
            {
                key: 'macros',
                parts: [
                    { key: 'protein', share: macroShare(eaten.protein, targets.protein) },
                    { key: 'sugar', share: limits && ifEaten(sugarShare(sugarFibre, limits.sugar)) },
                    { key: 'fibre', share: limits && fibreShare(sugarFibre, limits.fibre) },
                    { key: 'fat', share: macroShare(eaten.fat, targets.fat) },
                    { key: 'carbs', share: macroShare(eaten.carbs, targets.carbs) },
                ],
            },
            { key: 'micronutrients', share: ifEaten(micronutrientShare(micronutrients, person)) },
        ],
    };
};
