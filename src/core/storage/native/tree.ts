import type { TreeRecordKind, TreeRecords } from '@core/tree';
import { createLogger } from '@core/logger';
import type { TreeStorage } from '../treeStorage';
import { getDatabase } from './connection';

const logger = createLogger('DB:tree');

// ==================== TREE ====================

// One JSON text by id in each table, as the web keeps one map per kind (ADR 0079).
const TABLES: Record<TreeRecordKind, string> = { plantings: 'tree_plantings', waterings: 'tree_waterings', points: 'tree_points' };

const loadTable = async <Kind extends TreeRecordKind>(kind: Kind): Promise<Record<string, TreeRecords[Kind][string]>> => {
    const database = await getDatabase();
    const rows = await database.getAllAsync<{ id: string; data: string }>(`SELECT id, data FROM ${TABLES[kind]}`);
    return Object.fromEntries(rows.map(({ id, data }) => [id, JSON.parse(data) as TreeRecords[Kind][string]]));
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
        const database = await getDatabase();
        const changed = change((await loadTable(kind))[id]);
        if (changed !== undefined) {
            await database.runAsync(`INSERT OR REPLACE INTO ${TABLES[kind]} (id, data) VALUES (?, ?)`, [id, JSON.stringify(changed)]);
        }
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
        const [plantings, waterings, points] = await Promise.all([loadTable('plantings'), loadTable('waterings'), loadTable('points')]);
        return { plantings, waterings, points };
    } catch (error) {
        logger.error('Error loading the tree:', error);
        return null;
    }
};
