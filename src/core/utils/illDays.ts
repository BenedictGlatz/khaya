import type { DailyData, ISODate } from '@core/storage/types';

/**
 * The days marked as ill (#577).
 * @param days - The days' tracking data
 * @returns The days
 */
export const illDaysOf = (days: Readonly<Record<ISODate, DailyData>>): ReadonlySet<ISODate> =>
    new Set(Object.keys(days).filter(date => days[date]?.ill === true));
