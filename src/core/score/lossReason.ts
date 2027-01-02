// Why a day's points are fewer than its parts add up to (#577, #568), so that the app can say it.
import type { DailyData } from '@core/storage/types';
import { readAlcoholDay } from '@core/utils/alcohol';
import { readTick } from '@core/utils/tickCards';
import { lacksWater } from './partPoints';

/** What took points: smoking, too little water, or alcohol. */
export type LossReason = 'smoking' | 'water' | 'alcohol';

/**
 * The reason why points of a day did not count, for a day on which some did not.
 * @param day - What the day holds
 * @returns The reason, or undefined when the day does not say it; smoking takes all, so it comes first. Water before alcohol, as it can still be made good
 */
export const lossReasonOf = (day: DailyData | undefined): LossReason | undefined => {
    if (readTick(day, 'smoking') === false) return 'smoking';
    if (lacksWater(day?.scoreParts)) return 'water';
    if (readAlcoholDay(day).drinks.length > 0) return 'alcohol';
    return undefined;
};
