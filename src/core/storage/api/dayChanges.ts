// How a day's tracking data is changed: one change after the other, field by field.
import { loadAllDailyDataFromDB, saveDailyDataToDB } from '../database';
import type { DailyData, ISODate } from '../types';
import { announceDayChange } from './dayEvents';
import { ensureDbInitialized } from './ensureDb';

// Each change reads the day before it writes, so two at once (a glass and the sauna mark) would otherwise lose one of them.
let lastChange: Promise<unknown> = Promise.resolve();

/**
 * Waits for the changes under way.
 * @returns Resolves once they are stored
 */
export const changesStored = (): Promise<unknown> => lastChange;

/**
 * Changes some fields of a day and keeps the rest.
 * @param date - Date in 'YYYY-MM-DD' format
 * @param changes - The fields, where undefined removes one; as a function of the day when they build on what it holds
 * @returns Save result
 */
export const changeDay = (date: ISODate, changes: DailyData | ((day: DailyData) => DailyData)): Promise<boolean> => {
    const change = lastChange.then(async () => {
        await ensureDbInitialized();
        const stored: DailyData = (await loadAllDailyDataFromDB())[date] ?? {};
        const day: DailyData = { ...stored, ...(typeof changes === 'function' ? changes(stored) : changes) };
        for (const key of Object.keys(day)) {
            if (day[key] === undefined) delete day[key];
        }
        const isSaved = await saveDailyDataToDB(date, day);
        announceDayChange();
        return isSaved;
    });
    lastChange = change.catch(() => undefined);
    return change;
};
