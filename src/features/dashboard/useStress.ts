import { useCallback, useState } from 'react';
import { loadStressLevels, saveStressLevel } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import type { StressLevel } from '@core/utils/stress';

/** How many days the stress sheet offers: today and the six before, a week. */
export const STRESS_DAYS = 7;

/** What {@link useStress} hands the stress card. */
export interface StressState {
    /** The last seven days, oldest first; the last is today. */
    days: ISODate[];
    /** The level of each of those days that has one. */
    levels: Partial<Record<ISODate, StressLevel>>;
    /** Reads the levels again. */
    reload: () => Promise<void>;
    /** Sets one level for some days, or clears it with null, and saves it at once. */
    setLevel: (dates: readonly ISODate[], level: StressLevel | null) => void;
}

/**
 * The stress of the last week, for Start's stress card (#317): today's level,
 * and the days before for a stressful week rated afterwards. A change shows at
 * once and is saved in the days' tracking data, which the web app syncs.
 * @param today - Today, as 'YYYY-MM-DD'
 * @returns The days, their levels and how to change them
 */
export const useStress = (today: ISODate): StressState => {
    const [levels, setLevels] = useState<Partial<Record<ISODate, StressLevel>>>({});
    const days: ISODate[] = [];
    for (let back = STRESS_DAYS - 1; back >= 0; back--) days.push(toLocalISODate(addDays(fromLocalISODate(today), -back)));
    const firstDay = days[0] ?? today;

    const reload = useCallback(async (): Promise<void> => {
        const week: ISODate[] = [];
        for (let offset = 0; offset < STRESS_DAYS; offset++) week.push(toLocalISODate(addDays(fromLocalISODate(firstDay), offset)));
        setLevels(await loadStressLevels(week));
    }, [firstDay]);

    const setLevel = (dates: readonly ISODate[], level: StressLevel | null): void => {
        setLevels(current => {
            const next = { ...current };
            for (const date of dates) {
                if (level === null) delete next[date];
                else next[date] = level;
            }
            return next;
        });
        void saveStressLevel(dates, level);
    };

    return { days, levels, reload, setLevel };
};
