// What drinking means for the points of a day (#622): a first part belongs to the foundation, the rest up to the goal gives points.
import { MINIMUM_RECOMMENDED_GLASSES } from '@core/constants';
import { clampShare, shareBetween } from './scoreParts';

/** What a day's water is judged by. */
export interface WaterDay {
    /** The glasses drunk, or null when only known is that the goal was missed. */
    glasses: number | null;
    /** The goal in glasses. */
    goal: number;
}

/**
 * The glasses that belong to the foundation.
 * @param goal - The day's goal in glasses
 * @returns 1.5 l, or the goal when that is lower
 */
export const waterFloor = (goal: number): number => Math.min(MINIMUM_RECOMMENDED_GLASSES, goal);

/**
 * How much of the foundation was drunk. All of the day's points count by it, as by alcohol.
 * @param water - The day's water, or null when it is not counted
 * @returns 0 to 1; 1 where nobody counted, since not writing something down is no harm to the body
 */
export const waterFoundation = (water: WaterDay | null): number =>
    (water === null || water.glasses === null ? 1 : clampShare(water.glasses / waterFloor(water.goal)));

/**
 * How much of the points for water was reached: what lies between the foundation and the goal.
 * @param water - The day's water, or null when it is not counted
 * @returns 0 to 1, or null when it is not counted; more than the goal gives nothing extra
 */
export const waterShare = (water: WaterDay | null): number | null => {
    if (water === null) return null;
    if (water.glasses === null) return 0;
    const floor = waterFloor(water.goal);
    if (water.goal <= floor) return water.glasses >= water.goal ? 1 : 0;
    return shareBetween(water.glasses, water.goal, floor);
};
