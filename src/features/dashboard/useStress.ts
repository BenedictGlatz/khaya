import { useCallback, useState } from 'react';
import { loadStressLevels, saveStressLevel } from '@core/storage';
import { DAYS_PER_WEEK } from '@core/constants';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, startOfWeek, toLocalISODate } from '@core/utils/dates';
import type { StressLevel } from '@core/utils/stress';

/** The weeks the stress sheet offers: this one and the one before. */
export type StressWeek = 'previous' | 'current';

/** What {@link useStress} hands the stress card. */
export interface StressState {
    /** The seven days of each week, from the weekday the user's weeks start on. */
    weeks: Record<StressWeek, ISODate[]>;
    /** The level of each of those days that has one. */
    levels: Partial<Record<ISODate, StressLevel>>;
    /** Reads the levels again. */
    reload: () => Promise<void>;
    /** Sets one level for some days, or clears it with null, and saves it at once. */
    setLevel: (dates: readonly ISODate[], level: StressLevel | null) => void;
}

// The days of a week, counted in weeks from the one that starts on a day.
const weekFrom = (firstDay: ISODate, weekOffset: number): ISODate[] => {
    const days: ISODate[] = [];
    for (let index = 0; index < DAYS_PER_WEEK; index++) {
        days.push(toLocalISODate(addDays(fromLocalISODate(firstDay), weekOffset * DAYS_PER_WEEK + index)));
    }
    return days;
};

/**
 * The stress of this week and the one before, for Start's stress card (#317, #395):
 * today's level, and the days around it for a stressful week rated afterwards. A change shows at
 * once and is saved in the days' tracking data, which the web app syncs.
 * @param today - Today, as 'YYYY-MM-DD'
 * @param weekStartDay - The weekday the user's weeks start on, 0 = Sunday
 * @returns The days, their levels and how to change them
 */
export const useStress = (today: ISODate, weekStartDay: number): StressState => {
    const [levels, setLevels] = useState<Partial<Record<ISODate, StressLevel>>>({});
    const firstDay = toLocalISODate(startOfWeek(fromLocalISODate(today), weekStartDay));

    const reload = useCallback(async (): Promise<void> => {
        setLevels(await loadStressLevels([...weekFrom(firstDay, -1), ...weekFrom(firstDay, 0)]));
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

    return { weeks: { previous: weekFrom(firstDay, -1), current: weekFrom(firstDay, 0) }, levels, reload, setLevel };
};
