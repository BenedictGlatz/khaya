// Two marks of a day that belong to no card: being ill (#577), and what a day with smoking would have given (#568).
import { illDaysOf } from '@core/utils/illDays';
import type { ISODate } from '../types';
import { loadAllDailyData } from './dailyData';
import { changeDay, changesStored } from './dayChanges';

/**
 * The days the user marked as ill (#577), on which no training was due.
 * @returns The days
 */
export const loadIllDays = async (): Promise<ReadonlySet<ISODate>> => {
    await changesStored();
    return illDaysOf(await loadAllDailyData());
};

/**
 * Marks a day as ill, or takes that back.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param isIll - Whether the user is ill
 * @returns Save result
 */
export const saveIllDay = (date: ISODate, isIll: boolean): Promise<boolean> => changeDay(date, { ill: isIll || undefined });

/**
 * Keeps what a day with smoking would have given, or takes it away (#568).
 * @param date - Date in 'YYYY-MM-DD' format
 * @param points - The points, or null on a smoke-free day
 * @returns Save result
 */
export const saveMissedPoints = (date: ISODate, points: number | null): Promise<boolean> => changeDay(date, { missedPoints: points ?? undefined });

/**
 * What a day with smoking would have given.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns The points, or null on a smoke-free day and without a tree
 */
export const loadMissedPoints = async (date: ISODate): Promise<number | null> => {
    const points = (await loadAllDailyData())[date]?.missedPoints;
    return typeof points === 'number' && points > 0 ? points : null;
};
