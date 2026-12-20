import {
    loadAllDailyDataFromDB,
    saveDailyDataToDB,
} from '../database';
import { ensureDbInitialized } from './ensureDb';
import type { DailyData, ISODate } from '../types';
import { readStressLevel } from '@core/utils/stress';
import type { StressLevel } from '@core/utils/stress';

// ==================== DAILY DATA ====================

/**
 * Save daily tracking data for a specific date.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param data - Daily tracking data
 * @returns Save result
 */
export const saveDailyData = async (date: ISODate, data: DailyData): Promise<boolean> => {
    await ensureDbInitialized();
    return saveDailyDataToDB(date, data);
};

/**
 * Load all daily tracking data from the database.
 * @returns All daily data keyed by date
 */
export const loadAllDailyData = async (): Promise<Record<ISODate, DailyData>> => {
    await ensureDbInitialized();
    return loadAllDailyDataFromDB();
};

// ==================== WATER ====================

/**
 * How many glasses of water were drunk on a day (#257), kept in the day's tracking data.
 * @param date - Date in 'YYYY-MM-DD' format
 * @returns The glasses, 0 when none are noted
 */
export const loadWaterGlasses = async (date: ISODate): Promise<number> => {
    const day = (await loadAllDailyData())[date];
    const glasses = day?.waterGlasses;
    return typeof glasses === 'number' && Number.isFinite(glasses) && glasses > 0 ? Math.floor(glasses) : 0;
};

/**
 * Note how many glasses of water were drunk on a day, keeping the day's other tracking data.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param glasses - The glasses drunk that day
 * @returns Save result
 */
export const saveWaterGlasses = async (date: ISODate, glasses: number): Promise<boolean> => {
    const day = (await loadAllDailyData())[date] ?? {};
    return saveDailyData(date, { ...day, waterGlasses: Math.max(0, Math.floor(glasses)) });
};

// ==================== STRESS ====================

/**
 * How stressful each of some days was (#317), kept in the days' tracking data.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @returns The level of each day that has one
 */
export const loadStressLevels = async (dates: readonly ISODate[]): Promise<Partial<Record<ISODate, StressLevel>>> => {
    const allDays = await loadAllDailyData();
    const levels: Partial<Record<ISODate, StressLevel>> = {};
    for (const date of dates) {
        const level = readStressLevel(allDays[date]?.stressLevel);
        if (level !== null) levels[date] = level;
    }
    return levels;
};

/**
 * Notes how stressful some days were, keeping each day's other tracking data;
 * one level for a whole week at once, or for a single day.
 * @param dates - The days, as 'YYYY-MM-DD'
 * @param level - The level, or null to clear it
 * @returns Whether every day was saved
 */
export const saveStressLevel = async (dates: readonly ISODate[], level: StressLevel | null): Promise<boolean> => {
    const allDays = await loadAllDailyData();
    let saved = true;
    for (const date of dates) {
        const { stressLevel: _previous, ...rest } = allDays[date] ?? {};
        const day = level === null ? rest : { ...rest, stressLevel: level };
        saved = (await saveDailyData(date, day)) && saved;
    }
    return saved;
};
