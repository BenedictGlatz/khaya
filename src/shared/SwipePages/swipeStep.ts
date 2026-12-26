/**
 * What a sideways swipe on pages lying side by side does: a swipe to the left
 * shows the next page, to the right the previous one, as when turning a page.
 */
import { PAGE_SWIPE_DISTANCE_PX, PAGE_SWIPE_FLICK_SPEED } from '@core/constants';

/** -1 for the previous page, 1 for the next, 0 to stay. */
export type PageStep = -1 | 0 | 1;

/**
 * The page a finished swipe leads to.
 * @param distanceX - How far the finger moved sideways, in pixels (positive to the right)
 * @param speedX - Its sideways speed when lifted, in pixels per millisecond
 * @returns The step to take
 */
export const swipeStep = (distanceX: number, speedX: number): PageStep => {
    const farEnough = Math.abs(distanceX) >= PAGE_SWIPE_DISTANCE_PX;
    // A flick counts only in the direction the finger travelled overall.
    const flicked = Math.abs(speedX) >= PAGE_SWIPE_FLICK_SPEED && Math.sign(speedX) === Math.sign(distanceX);
    if (distanceX === 0 || (!farEnough && !flicked)) return 0;
    return distanceX < 0 ? 1 : -1;
};
