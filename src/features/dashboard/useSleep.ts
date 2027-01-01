import { useCallback, useState } from 'react';
import { DAYS_PER_WEEK } from '@core/constants';
import { importHealthSleep } from '@core/healthImport';
import { createLogger } from '@core/logger';
import { loadBedtime, loadSleepDays, saveTypedSleep } from '@core/storage';
import type { ISODate } from '@core/storage/types';
import { addDays, fromLocalISODate, toLocalISODate } from '@core/utils/dates';
import { NO_SLEEP, nightOf } from '@core/utils/sleep';
import type { SleepDay, SleepNight } from '@core/utils/sleep';
import { useAppResume } from '@shared/useAppResume';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

const logger = createLogger('useSleep');

/** What {@link useSleep} hands the sleep card and its tile. */
export interface SleepState {
    today: ISODate;
    /** The last seven days, today last; each stands for the night the user woke up from that day. */
    dates: ISODate[];
    /** What is known about one of those nights. */
    dayOf: (date: ISODate) => SleepDay;
    /** The usual bedtime, taken for last night when the card is passive and nothing else is known (#566); else null. */
    assumedBedtime: string | null;
    /** Notes a night the user typed, or takes it away with null; it shows at once. */
    save: (date: ISODate, night: SleepNight | null) => Promise<boolean>;
}

/**
 * The last seven nights, for Start's sleep card (#530). They are kept in the days' tracking data, which the web app
 * syncs. What is on the device shows at once, and again when Apple Health sent more.
 * @param today - Today, as 'YYYY-MM-DD'
 * @param isPassive - Whether the card ticks itself off (#565)
 * @returns The nights and how to note one
 */
export const useSleep = (today: ISODate, isPassive = false): SleepState => {
    const [bedtime, setBedtime] = useState<string | null>(null);
    const [days, setDays] = useState<Partial<Record<ISODate, SleepDay>>>({});
    const dates = Array.from({ length: DAYS_PER_WEEK }, (_, index) => toLocalISODate(addDays(fromLocalISODate(today), index + 1 - DAYS_PER_WEEK)));
    const range = dates.join();

    const load = useCallback(() => {
        let isWanted = true;
        const show = async (): Promise<void> => {
            const [storedDays, storedBedtime] = await Promise.all([loadSleepDays(range.split(',')), loadBedtime()]);
            if (!isWanted) return;
            setDays(storedDays);
            setBedtime(storedBedtime);
        };
        const showAndImport = async (): Promise<void> => {
            await show();
            // Web only; does nothing offline.
            if (await importHealthSleep() > 0) await show();
        };
        showAndImport().catch((error: unknown) => logger.error('Loading the sleep failed:', error));
        return () => { isWanted = false; };
    }, [range]);
    useLoadWhenShown(load);
    // Back in the app, which does not show the screen anew: the Shortcut may have run meanwhile.
    useAppResume(load);

    return {
        today, dates,
        assumedBedtime: isPassive && nightOf(days[today] ?? NO_SLEEP) === null ? bedtime : null,
        dayOf: date => days[date] ?? NO_SLEEP,
        save: (date, night) => {
            setDays(before => ({ ...before, [date]: { ...(before[date] ?? NO_SLEEP), typed: night } }));
            return saveTypedSleep(date, night);
        },
    };
};
