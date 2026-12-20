/**
 * Which weigh-ins from Apple Health go into the weight history. Free of React
 * and of the network, so it can be tested on its own.
 */
import type { ISODate, WeightDeletions, WeightHistory } from '@core/storage/types';
import { toLocalISODate } from '@core/utils/dates';

/** A weigh-in the iOS Shortcut sent to the server. */
export interface ImportedWeight {
    kg: number;
    /** When the scale measured it, as an ISO timestamp. */
    measuredAt: string;
    /** Body fat in % measured with it (#319), if the scale gave one. */
    bodyFat?: number;
}

/** A weigh-in to store under a calendar day. */
export interface WeighInToSave {
    date: ISODate;
    weight: number;
    /** Body fat in % measured with it, if any. */
    bodyFat?: number;
}

/**
 * Picks the imported weigh-ins the history does not have yet. The history
 * holds one weight per day, so the day's latest measurement counts. A day that
 * already has a weight keeps it unless the measurement came after it was
 * saved: a weight typed in by hand later wins, and so does a later weigh-in.
 * Saving stamps the entry with the current time, so the same weigh-in is not
 * picked again. A day whose weigh-in was deleted after the measurement stays
 * empty (#259): the server keeps sending it, but the user took it out.
 * @param imported - Weigh-ins from the server, in any order
 * @param history - The device's weight history
 * @param deletions - When the weigh-in of a day was deleted
 * @returns One entry per day to store, oldest day first
 */
export const weighInsToSave = (
    imported: readonly ImportedWeight[],
    history: WeightHistory,
    deletions: WeightDeletions = {},
): WeighInToSave[] => {
    // The latest measurement of each local calendar day.
    const latestByDate = new Map<ISODate, ImportedWeight>();
    for (const weighIn of imported) {
        const measured = new Date(weighIn.measuredAt);
        if (Number.isNaN(measured.getTime())) continue;
        const date = toLocalISODate(measured);
        const known = latestByDate.get(date);
        if (!known || Date.parse(known.measuredAt) < measured.getTime()) {
            latestByDate.set(date, weighIn);
        }
    }

    const toSave: WeighInToSave[] = [];
    for (const [date, weighIn] of latestByDate) {
        const existing = history[date];
        if (existing && Date.parse(existing.timestamp) >= Date.parse(weighIn.measuredAt)) continue;
        const deletedAt = deletions[date];
        if (deletedAt && Date.parse(deletedAt) >= Date.parse(weighIn.measuredAt)) continue;
        toSave.push(weighIn.bodyFat === undefined ? { date, weight: weighIn.kg } : { date, weight: weighIn.kg, bodyFat: weighIn.bodyFat });
    }
    return toSave.sort((a, b) => a.date.localeCompare(b.date));
};
