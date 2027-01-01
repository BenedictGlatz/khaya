import { useCallback, useEffect, useState } from 'react';
import { loadTreeRecords, onTreeChange } from '@core/storage';
import { treeOf } from '@core/tree';
import type { Tree } from '@core/tree';
import { toLocalISODate } from '@core/utils/dates';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';

/**
 * The tree for Start's card (#563). It follows the points, which come in while Start is open.
 * @returns The tree, or null while it is loading or cannot be read
 */
export const useTreeOnStart = (): Tree | null => {
    const [tree, setTree] = useState<Tree | null>(null);
    const load = useCallback((): void => {
        void loadTreeRecords().then(records => setTree(records && treeOf(records, toLocalISODate(new Date()))));
    }, []);
    useLoadWhenShown(load);
    useEffect(() => onTreeChange(load), [load]);
    return tree;
};
