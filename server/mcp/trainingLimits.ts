// What the training tools accept, for their arguments and the schemas that describe them.
import { HOLD_LIMITS, TIME_LIMITS, toMinutes } from '@core/training';

/** How many days back the log goes when no start is given. */
export const DEFAULT_WORKOUT_DAYS = 28;
export const MAX_PLAN_NAME_LENGTH = 60;
export const MAX_ID_LENGTH = 100;
export const MAX_DAYS = 14;
export const MAX_EXERCISES_PER_DAY = 30;
export const MINUTES_LIMITS = { min: toMinutes(TIME_LIMITS.minSeconds), max: toMinutes(TIME_LIMITS.maxSeconds) };
export const HOLD_SECONDS_LIMITS = { min: HOLD_LIMITS.min, max: HOLD_LIMITS.max };
