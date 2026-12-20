/**
 * The weigh-ins as the weight page lists them (#259): newest first, grouped
 * by month. Free of React, so it can be tested on its own.
 */
import type { WeightEntry, WeightHistory } from '@core/storage/types';

/** The weigh-ins of one calendar month. */
export interface WeighInMonth {
    /** The month as YYYY-MM. */
    month: string;
    /** Its weigh-ins, newest first. */
    entries: WeightEntry[];
}

/**
 * Groups the weight history by month, newest month and newest day first.
 * @param history - Every weigh-in, keyed by date
 * @returns The months that have weigh-ins, newest first
 */
export const groupWeighInsByMonth = (history: WeightHistory): WeighInMonth[] => {
    const dates = Object.keys(history).sort().reverse();
    const months: WeighInMonth[] = [];
    for (const date of dates) {
        const record = history[date];
        if (!record) continue;
        const month = date.slice(0, 7);
        let group = months[months.length - 1];
        if (!group || group.month !== month) {
            group = { month, entries: [] };
            months.push(group);
        }
        group.entries.push({ date, ...record });
    }
    return months;
};
