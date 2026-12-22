import { DAY_TYPES } from '@core/calculations';
import type { DayType } from '@core/calculations';

/**
 * The kind of day a tap on the activity tile turns to.
 * @param type - The kind today is now
 * @returns The next one, from the last back to the first
 */
export const nextDayType = (type: DayType): DayType => DAY_TYPES[(DAY_TYPES.indexOf(type) + 1) % DAY_TYPES.length] ?? 'normal';
