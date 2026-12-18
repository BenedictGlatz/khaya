/**
 * Whether a planned day meets the rule Claude plans by (#242): at least the
 * protein target, and calories within a tolerance of the calorie target,
 * either way. Free of storage, so the MCP server and the app can share it.
 */

/** The amounts of a day the rule looks at. */
export interface DayAmounts {
    calories: number;
    protein: number;
}

/** How a day stands against its targets. */
export interface DayTargetCheck {
    /** Planned minus target kcal, rounded: negative is too little, positive too much. */
    caloriesOffBy: number;
    /** Grams of protein still missing to the target, one decimal; 0 when it is reached. */
    proteinMissing: number;
    /** True when the calories are within the tolerance and the protein is reached. */
    meetsTargets: boolean;
}

// One decimal for grams, as the planner shows them.
const roundToTenth = (value: number): number => Math.round(value * 10) / 10;

/**
 * Checks one day's planned amounts against the targets.
 * @param planned - The day's planned kcal and protein
 * @param targets - The day's kcal and protein targets
 * @param calorieTolerance - How many kcal off the target still count, either way
 * @returns How far off the day is, and whether it meets the rule
 */
export const checkDayAgainstTargets = (planned: DayAmounts, targets: DayAmounts, calorieTolerance: number): DayTargetCheck => {
    const caloriesOffBy = planned.calories - targets.calories;
    // Judged at one decimal, as Claude and the planner see the grams: 149.96 g is 150 g.
    const proteinMissing = roundToTenth(Math.max(0, targets.protein - planned.protein));
    return {
        caloriesOffBy: Math.round(caloriesOffBy),
        proteinMissing,
        meetsTargets: Math.abs(caloriesOffBy) <= calorieTolerance && proteinMissing === 0,
    };
};
