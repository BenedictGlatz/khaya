import { SMOKE_FREE_BONUS_ID, firstPlanting, pointsOfDay, wateringId } from '@core/tree';
import type { TreeRecords, TreeSeed } from '@core/tree';
import { toLocalISODate } from '@core/utils/dates';
import { changeTreeRecordInDB, loadTreeRecordsFromDB } from '../database';
import type { ISODate } from '../types';
import { loadDeviceId } from './deviceId';
import { announceDayChange, announceTreeChange } from './dayEvents';
import { ensureDbInitialized } from './ensureDb';

// ==================== TREE ====================

// One change after the other: a watering adds to what is stored, so a second one must not read before the first has written.
let lastChange: Promise<unknown> = Promise.resolve();
const inTurn = (change: () => Promise<boolean>): Promise<boolean> => {
    const turn = lastChange.then(change, change);
    lastChange = turn.catch(() => undefined);
    return turn;
};

/**
 * Load everything stored about the tree; `treeOf` adds it up.
 * @returns The records, or null when they cannot be read
 */
export const loadTreeRecords = async (): Promise<TreeRecords | null> => {
    await ensureDbInitialized();
    return loadTreeRecordsFromDB();
};

/**
 * Plant a seed. It is for good: where one is planted already, nothing changes.
 * @param seed - The seed
 * @param now - The moment
 * @returns Whether a seed is planted now, this one or the earlier one
 */
export const plantSeed = (seed: TreeSeed, now: Date): Promise<boolean> => inTurn(async () => {
    await ensureDbInitialized();
    const records = await loadTreeRecordsFromDB();
    if (!records) return false;
    if (firstPlanting(records.plantings)) return true;
    const isPlanted = await changeTreeRecordInDB('plantings', await loadDeviceId(), () => ({ seed, plantedAt: now.toISOString() }));
    // From now on the days earn points.
    announceDayChange();
    return isPlanted;
});

/**
 * Pour points on the tree. They are added to what this device poured today.
 * @param points - How many
 * @param now - The moment; its local day is the day of watering
 * @returns Success status
 */
export const waterTree = (points: number, now: Date): Promise<boolean> => inTurn(async () => {
    await ensureDbInitialized();
    const date = toLocalISODate(now);
    return changeTreeRecordInDB('waterings', wateringId(date, await loadDeviceId()), (stored) => ({ date, points: (stored?.points ?? 0) + points }));
});

/**
 * Save the points a day earned, replacing what it had. The score of the day calls it whenever it changes (#564),
 * also for an earlier day that was corrected.
 * @param date - The day
 * @param points - Its points; more than a day can give count as the most
 * @returns Success status
 */
export const savePointsOfDay = (date: ISODate, points: number): Promise<boolean> => inTurn(async () => {
    await ensureDbInitialized();
    const earned = pointsOfDay(points);
    // An unchanged day is no change for the sync either.
    let isNew = false;
    const isSaved = await changeTreeRecordInDB('points', date, (stored) => {
        isNew = stored !== earned;
        return isNew ? earned : undefined;
    });
    if (isNew) announceTreeChange();
    return isSaved;
});

/**
 * Keeps the bonus after a smoke-free month (#568). It is given once in the life of a tree, so one that is there stays.
 * @param points - The points
 * @returns Success status
 */
export const saveSmokeFreeBonus = (points: number): Promise<boolean> => inTurn(async () => {
    await ensureDbInitialized();
    const isSaved = await changeTreeRecordInDB('points', SMOKE_FREE_BONUS_ID, (stored) => (stored === undefined ? points : undefined));
    announceTreeChange();
    return isSaved;
});
