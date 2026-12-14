/**
 * What a sideways swipe on the planner's week bar does: a swipe to the left
 * shows the next week, to the right the previous one, as when turning a page.
 */
import { WEEK_SWIPE_DISTANCE_PX, WEEK_SWIPE_FLICK_SPEED } from '@core/constants';

/** -1 for the previous week, 1 for the next, 0 to stay. */
export type WeekStep = -1 | 0 | 1;

/**
 * The week a finished swipe leads to.
 * @param distanceX - How far the finger moved sideways, in pixels (positive to the right)
 * @param speedX - Its sideways speed when lifted, in pixels per millisecond
 * @returns The step to take
 */
export const weekSwipeStep = (distanceX: number, speedX: number): WeekStep => {
    const farEnough = Math.abs(distanceX) >= WEEK_SWIPE_DISTANCE_PX;
    // A flick counts only in the direction the finger travelled overall.
    const flicked = Math.abs(speedX) >= WEEK_SWIPE_FLICK_SPEED && Math.sign(speedX) === Math.sign(distanceX);
    if (distanceX === 0 || (!farEnough && !flicked)) return 0;
    return distanceX < 0 ? 1 : -1;
};
