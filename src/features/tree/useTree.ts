import { useCallback, useEffect, useRef, useState } from 'react';
import { loadTreeRecords, onTreeChange, plantSeed, waterTree } from '@core/storage';
import type { Tree, TreeSeed } from '@core/tree';
import { cmFromPoints, treeOf } from '@core/tree';
import { toLocalISODate } from '@core/utils/dates';
import { useAppResume } from '@shared/useAppResume';
import { useLoadWhenShown } from '@shared/useLoadWhenShown';
import { loadShownHeight, saveShownHeight } from './shownHeight';

/** What the tree's page works with. */
export interface TreeData {
    /** Undefined until it is loaded, null when it cannot be read. */
    tree: Tree | null | undefined;
    /** The height the user has seen on this device when the page opened. */
    shownCm: number;
    /** Plants a seed for good; answers whether one is planted now. */
    plant: (seed: TreeSeed) => Promise<boolean>;
    /** Pours points; answers whether that was stored. */
    water: (points: number) => Promise<boolean>;
    /** Notes that the tree was seen at a height. */
    markShown: (heightCm: number) => void;
}

/**
 * The tree out of the storage, for its page. It is read again whenever the page is shown and when the app comes
 * back to the front, perhaps on another day, on which "today" begins anew.
 * @returns The tree and what can be done with it
 */
export const useTree = (): TreeData => {
    const [tree, setTree] = useState<Tree | null | undefined>(undefined);
    const [shownCm, setShownCm] = useState(0);
    const latest = useRef<Tree | null>(null);
    // An answer that comes after a newer question is not used.
    const question = useRef(0);

    const load = useCallback(async (): Promise<Tree | null> => {
        question.current += 1;
        const own = question.current;
        const records = await loadTreeRecords();
        // The day is taken fresh: the page may be open across midnight.
        const loaded = records && treeOf(records, toLocalISODate(new Date()));
        const shown = loaded ? await loadShownHeight(loaded) : 0;
        if (own !== question.current) return loaded;
        latest.current = loaded;
        setShownCm(shown);
        setTree(loaded);
        return loaded;
    }, []);
    const loadShown = useCallback(() => { void load(); }, [load]);
    useLoadWhenShown(loadShown);
    useAppResume(loadShown);
    // The points of the day come in while the page is open, as right after planting.
    useEffect(() => onTreeChange(loadShown), [loadShown]);

    const plant = useCallback(async (seed: TreeSeed): Promise<boolean> => {
        const isStored = await plantSeed(seed, new Date());
        await load();
        return isStored;
    }, [load]);
    const water = useCallback(async (points: number): Promise<boolean> => {
        const before = latest.current;
        // What is being read right now does not know this watering yet.
        question.current += 1;
        if (before) {
            // At once, as the scene shows it; what is stored is read right after.
            const grownCm = cmFromPoints(points);
            const after = { ...before, heightCm: before.heightCm + grownCm, todayCm: before.todayCm + grownCm, waitingPoints: Math.max(0, before.waitingPoints - points) };
            latest.current = after;
            setTree(after);
        }
        const isStored = await waterTree(points, new Date());
        await load();
        return isStored;
    }, [load]);
    const markShown = useCallback((heightCm: number): void => {
        if (latest.current?.planting) void saveShownHeight(latest.current, heightCm);
    }, []);
    return { tree, shownCm, plant, water, markShown };
};
