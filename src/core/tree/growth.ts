// What the stored records of the tree add up to (ADR 0080). Several devices write them, some of them
// offline, so nothing here is a running total that one device could overwrite for another: each device
// adds records of its own, and the tree is their sum.
import type { ISODate, ISODateTime } from '@core/storage/types';
import { MAX_SMOKE_FREE_BONUS, SMOKE_FREE_BONUS_ID } from './smokeFreeBonus';
import type { TreeSeed } from './stages';
import { MAX_POINTS_PER_DAY, TREE_SEEDS, cmFromPoints } from './stages';

/** A seed planted on one device. */
export interface Planting {
    seed: TreeSeed;
    plantedAt: ISODateTime;
}

/** What one device poured on one day, all of its waterings together. */
export interface Watering {
    /** The day it was poured, by that device's clock and time zone. */
    date: ISODate;
    points: number;
}

/** Everything stored about the tree. */
export interface TreeRecords {
    /** By the device that planted. */
    plantings: Readonly<Record<string, Planting>>;
    /** By day and device, see {@link wateringId}. */
    waterings: Readonly<Record<string, Watering>>;
    /** The points each day earned, which may still change for a while, and the one bonus (`SMOKE_FREE_BONUS_ID`). */
    points: Readonly<Record<ISODate, number>>;
}

/** The kinds of records, as the storage keeps them. */
export type TreeRecordKind = keyof TreeRecords;

/** The tree as it stands. */
export interface Tree {
    /** The planting that counts, or null as long as no seed is planted. */
    planting: (Planting & { id: string }) | null;
    heightCm: number;
    /** How much of it was poured today. */
    todayCm: number;
    /** Points earned and not poured yet. */
    waitingPoints: number;
    /** What today has earned so far, poured or not. */
    todayPoints: number;
}

/**
 * The id of the record holding what a device poured on a day.
 * @param date - The day
 * @param deviceId - The device
 * @returns The id
 */
export const wateringId = (date: ISODate, deviceId: string): string => `${date}_${deviceId}`;

// What is stored may come from another version of the app, so each number is checked.
const pointsIn = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0);

/**
 * The points a day counts with.
 * @param points - What was stored or worked out
 * @returns Whole points, 0 to 100
 */
export const pointsOfDay = (points: unknown): number => Math.min(MAX_POINTS_PER_DAY, pointsIn(points));

/**
 * The planting that counts: the first one. Two devices without a connection could each plant a seed;
 * all devices then agree on the earlier one.
 * @param plantings - Every planting, by device
 * @returns The first with its id, or null without any
 */
export const firstPlanting = (plantings: TreeRecords['plantings']): Tree['planting'] => {
    let first: Tree['planting'] = null;
    for (const [id, planting] of Object.entries(plantings)) {
        if (!(TREE_SEEDS as readonly string[]).includes(planting.seed)) continue;
        // At the very same moment the id decides, so that every device decides the same.
        const isEarlier = !first || planting.plantedAt < first.plantedAt || (planting.plantedAt === first.plantedAt && id < first.id);
        if (isEarlier) first = { ...planting, id };
    }
    return first;
};

/**
 * Adds the records up to the tree.
 *
 * The height is everything ever poured, so it never falls. What waits is everything earned less
 * everything poured, and never below nothing: when a day is corrected downwards after it was poured,
 * or two devices offline poured the same points, the tree keeps its height and the next points
 * earned make up for it.
 * @param records - Everything stored about the tree
 * @param today - Today, on this device
 * @returns The tree
 */
export const treeOf = (records: TreeRecords, today: ISODate): Tree => {
    let poured = 0;
    let pouredToday = 0;
    for (const { date, points } of Object.values(records.waterings)) {
        poured += pointsIn(points);
        if (date === today) pouredToday += pointsIn(points);
    }
    const { [SMOKE_FREE_BONUS_ID]: bonus, ...days } = records.points;
    const earned = Object.values(days).reduce((sum, points) => sum + pointsOfDay(points), Math.min(MAX_SMOKE_FREE_BONUS, pointsIn(bonus)));
    return {
        planting: firstPlanting(records.plantings),
        heightCm: cmFromPoints(poured),
        todayCm: cmFromPoints(pouredToday),
        waitingPoints: Math.max(0, earned - poured),
        todayPoints: pointsOfDay(records.points[today]),
    };
};
