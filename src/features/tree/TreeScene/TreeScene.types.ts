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
    /**
     * The height the user has seen, by default the height itself. A higher tree starts there and grows
     * to its height by itself after a moment, so that nothing happens unseen.
     */
    shownCm?: number;
    /** Called whenever the tree has come to rest at a height, with everything before it seen. */
    onShown?: (heightCm: number) => void;
    /** Kept free at the bottom for a bar over the scene, the safe area included. */
    bottomSpace?: number;
    /** Where the texts at the top begin from the left, for a button before them. */
    headerLeft?: number;
    /** Kept free at the right of the hint at the bottom, for the chameleon on the bar; only the web has it. */
    hintRight?: number;
    /** Whether it is a card in a page and not the page itself: no safe area, smaller texts, and the page names the tree. */
    isCard?: boolean;
    /** Whether the page that holds it is not the shown one: then nothing moves, and new growth waits. */
    isResting?: boolean;
    ref?: Ref<TreeSceneHandle>;
}
