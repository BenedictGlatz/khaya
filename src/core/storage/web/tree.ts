import type { TreeRecordKind, TreeRecords } from '@core/tree';
import { createLogger } from '@core/logger';
import entryStore from '../entryStore';
import type { TreeStorage } from '../treeStorage';
import { STORAGE_KEYS } from './keys';

const logger = createLogger('WebDB:tree');

// ==================== TREE ====================

// Each kind is one entry, a map by id. The sync takes every id as a record of its own (`MAP_KEYS` in
// @core/sync/records), so what two devices added offline comes together.
const KEYS: Record<TreeRecordKind, string> = {
    plantings: STORAGE_KEYS.TREE_PLANTINGS,
    waterings: STORAGE_KEYS.TREE_WATERINGS,
    points: STORAGE_KEYS.TREE_POINTS,
};

const loadMap = async <Kind extends TreeRecordKind>(kind: Kind): Promise<Record<string, TreeRecords[Kind][string]>> => {
    const json = await entryStore.getItem(KEYS[kind]);
    return json ? (JSON.parse(json) as Record<string, TreeRecords[Kind][string]>) : {};
};

/**
 * Changes one record of the tree, or adds it.
 * @param kind - Which kind of record
 * @param id - Its id
 * @param change - Gets what is stored and returns what to store, or undefined for no change
 * @returns True if saved, or if there was nothing to change
 */
export const changeTreeRecordInDB: TreeStorage['changeTreeRecordInDB'] = async (kind, id, change) => {
    try {
        const records = await loadMap(kind);
        const changed = change(records[id]);
        if (changed !== undefined) await entryStore.setItem(KEYS[kind], JSON.stringify({ ...records, [id]: changed }));
        return true;
    } catch (error) {
        logger.error(`Error saving to the tree's ${kind}:`, error);
        return false;
    }
};

/**
 * Loads everything stored about the tree.
 * @returns The records, or null on error
 */
export const loadTreeRecordsFromDB = async (): Promise<TreeRecords | null> => {
    try {
        const [plantings, waterings, points] = await Promise.all([loadMap('plantings'), loadMap('waterings'), loadMap('points')]);
        return { plantings, waterings, points };
    } catch (error) {
        logger.error('Error loading the tree:', error);
        return null;
    }
};
