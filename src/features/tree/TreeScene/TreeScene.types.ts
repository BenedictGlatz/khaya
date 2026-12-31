import type { Ref } from 'react';
import type { TreeSeed } from '@core/tree';

/** What a page can make the tree do. */
export interface TreeSceneHandle {
    /**
     * The same as a tap on the tree: pours the waiting points, from the height it has to the new one.
     * It chooses by itself between the watering of every day and the change to another stage. Without
     * points the tree sways; while something plays, it jumps to its end.
     */
    water: () => void;
}

/** Props of {@link TreeScene}, the same on every platform. */
export interface TreeSceneProps {
    /** Which tree. */
    seed: TreeSeed;
    /** Its height in whole centimetres. */
    heightCm: number;
    /** How much of it grew today, in centimetres. */
    todayCm: number;
    /** Points that wait to be poured. */
    waitingPoints: number;
    /**
     * Called as soon as the points are poured, while the tree is still growing. The page adds
     * `cmFromPoints(points)` to the height and takes the points away; the scene shows both already.
     */
    onWater: (points: number) => void;
    ref?: Ref<TreeSceneHandle>;
}
