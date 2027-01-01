// What a day keeps that belongs to no card: being ill (#577), what a day with smoking would have given (#568) and where its points
// come from (#563).
import { readParts } from '@core/score/partPoints';
import type { PartPoints, StoredParts } from '@core/score/partPoints';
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

/**
 * Keeps where the points of a day come from, so that a month can be looked at later.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param parts - The points of each part
 * @returns Save result
 */
export const saveDayParts = (date: ISODate, parts: StoredParts): Promise<boolean> => changeDay(date, { scoreParts: parts });

/**
 * Where the points of the days come from.
 * @returns The parts of each day that kept them
 */
export const loadDayParts = async (): Promise<Readonly<Record<ISODate, PartPoints[]>>> => {
    const parts: Record<ISODate, PartPoints[]> = {};
    for (const [date, day] of Object.entries(await loadAllDailyData())) {
        const read = readParts(day.scoreParts);
        if (read) parts[date] = read;
    }
    return parts;
};
