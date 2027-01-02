// Why a day's points are fewer than its parts add up to (#577, #568), so that the app can say it.
import type { DailyData, ISODate } from '@core/storage/types';
import { readAlcoholDay } from '@core/utils/alcohol';
import { readTick } from '@core/utils/tickCards';

/** What took points: nothing entered yet today, nothing entered on an earlier day, smoking, or alcohol. */
export type LossReason = 'notYet' | 'noEntry' | 'smoking' | 'alcohol';

/**
 * The reason why points of a day did not count, for a day on which some did not.
 * @param day - What the day holds
 * @param date - The day
 * @param today - Today
 * @returns The reason; smoking takes all, so it comes before alcohol
 */
export const lossReasonOf = (day: DailyData | undefined, date: ISODate, today: ISODate): LossReason => {
    if (readTick(day, 'smoking') === false) return 'smoking';
    if (readAlcoholDay(day).drinks.length > 0) return 'alcohol';
    return date === today ? 'notYet' : 'noEntry';
};
