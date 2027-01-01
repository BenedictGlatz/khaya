// The heart card's values (#556), kept in the days' tracking data.
import { readHeartDay, takeHealthHeart } from '@core/utils/heart';
import type { HealthHeartDay, HeartDay } from '@core/utils/heart';
import type { ISODate } from '../types';
import { loadAllDailyData } from './dailyData';
import { changeDay } from './dayChanges';

/**
 * What some days hold about the heart.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @returns The pulse and the cardio fitness of each of those days
 */
export const loadHeartDays = async (dates: readonly ISODate[]): Promise<Partial<Record<ISODate, HeartDay>>> => {
    const allDays = await loadAllDailyData();
    return Object.fromEntries(dates.map(date => [date, readHeartDay(allDays[date])]));
};

/**
 * Notes the resting pulse the user counted on a day, or takes it away.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param pulse - Beats per minute, or null
 * @returns Save result
 */
export const saveRestingPulse = (date: ISODate, pulse: number | null): Promise<boolean> => changeDay(date, { restingPulse: pulse ?? undefined });

/**
 * Takes over the days from Apple Health that say something new.
 * @param days - The days as the server gives them
 * @returns How many days changed
 */
export const saveHealthHeart = async (days: readonly HealthHeartDay[]): Promise<number> => {
    const allDays = await loadAllDailyData();
    const news = days.filter(day => takeHealthHeart(allDays[day.date], day) !== null);
    for (const day of news) await changeDay(day.date, stored => takeHealthHeart(stored, day) ?? {});
    return news.length;
};
