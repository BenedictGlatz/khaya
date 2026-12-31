import type { TreeRecordKind, TreeRecords } from '@core/tree';

/** The tree's part of what a platform backend must provide (ADR 0080); part of `StorageBackend`. */
export interface TreeStorage {
    /**
     * Changes one record of the tree, or adds it. `change` gets what is stored under the id. Nothing is
     * written when it returns undefined, nor when what is there cannot be read.
     */
    changeTreeRecordInDB: <Kind extends TreeRecordKind>(
        kind: Kind, id: string, change: (stored: TreeRecords[Kind][string] | undefined) => TreeRecords[Kind][string] | undefined,
    ) => Promise<boolean>;
    /** Everything stored about the tree, or null when it cannot be read: an empty answer would offer to plant again. */
    loadTreeRecordsFromDB: () => Promise<TreeRecords | null>;
}
