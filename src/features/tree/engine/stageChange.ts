// What all changes from one stage to the next have in common, and the calm and the simple one.
// The large ones are in skeletonMorph.ts and pointMorph.ts.
import type { SceneHost } from './host';
import { mix, part, smooth } from './maths';
import { createOutlineMatch } from './outlineMatch';
import { FULL_GLOW, leavingGlow, risingGlow, setOpacity, showGlow, showRings, showSize } from './stageView';
import type { StageView } from './stageView';
import type { Water } from './water';
import type { Animation } from './watering';
import { openWorld } from './worldOpening';

/** Two stages while the tree changes from one to the other. */
export interface StageChange {
    host: SceneHost;
    old: StageView;
    next: StageView;
    /** The tree's size in the old stage, and in the new one. */
    oldSize: number;
    nextSize: number;
    water: Water;
    /** Lets the new stage's name appear, from a moment on. */
    showTitle: (time: number, from: number) => void;
    showGrowth: (time: number, from: number, to: number) => void;
}

/** When the growth is shown while a stage changes, in seconds. */
export const GROWTH_SHOWN = [0.8, 1.9] as const;
/** When the old world becomes still, in seconds. */
export const WORLD_STILL = [0.95, 1.6] as const;

/**
 * The change for a device that asks for less motion: the old world steps back, then the new one
 * appears. The two are never seen at once.
 * @param change - The two stages
 * @returns The animation
 */
export const calmChange = ({ host, old, next, showTitle, showGrowth }: Omit<StageChange, 'water'>): Animation => ({
    duration: 3.4,
    draw: (time) => {
        const leaves = smooth(part(time, 0.2, 1));
        const comes = smooth(part(time, 1.1, 2));
        setOpacity(host.cover, leaves);
        setOpacity(old.front, 1 - leaves);
        setOpacity(next.back, comes);
        setOpacity(next.front, comes);
        showTitle(time, 1.7);
        showGrowth(time, 0.35, 1.2);
    },
});

/**
 * The change by outline, for a tree that jumps over a stage because much water had been waiting:
 * the old tree becomes light, and the new one grows out of its outline.
 * @param change - The two stages
 * @returns The animation
 */
export const outlineChange = (change: StageChange): Animation => {
    const { host, old, next, oldSize, nextSize, water, showTitle, showGrowth } = change;
    const match = createOutlineMatch(change);
    const lightIsFull = 1.52;
    const colourReturns = 3.42;
    return {
        duration: 4.8,
        draw: (time) => {
            water.draw(time);
            showGrowth(time, ...GROWTH_SHOWN);
            // 1. The old tree fills with light from below, and the world behind it becomes still.
            const still = smooth(part(time, ...WORLD_STILL));
            setOpacity(host.cover, still);
            showSize(old, oldSize);
            showSize(next, nextSize);
            setOpacity(old.layers.clouds, 1 - still);
            setOpacity(old.layers.craft, 1 - still);
            setOpacity(old.layers.tree, time < lightIsFull ? 1 : 0);
            setOpacity(old.layers.farTrees, time < lightIsFull ? 1 : 0);
            // 2. Everything pauses; the shining outline moves its foot to the new place.
            match.place(smooth(part(time, 1.8, 2.6)), smooth(part(time, 2.4, 3.2)));
            // 3. The new tree grows out of it, first along the trunk, then over the crown's edge. What the
            // new tree does not have draws back afterwards, from the roots up and the tip last.
            const grows = part(time, 1.95, 2.95);
            const drawsBack = part(time, 2.5, 3.2);
            if (time < lightIsFull) showGlow(old, risingGlow(part(time, 0.6, 1.5)));
            else if (drawsBack <= 0) showGlow(old, [FULL_GLOW]);
            else showGlow(old, drawsBack >= 1 ? [] : [[null, 1 - drawsBack, 1]], match.leftover);
            if (grows < 1) showGlow(next, grows > 0 ? [[null, smooth(grows), 1]] : [], match.growth);
            else showGlow(next, leavingGlow(part(time, colourReturns, 4.3)));
            setOpacity(next.front, grows > 0 ? 1 : 0);
            setOpacity(next.back, time > 2.4 ? 1 : 0);
            setOpacity(next.layers.tree, time > colourReturns ? 1 : 0);
            setOpacity(next.layers.farTrees, time > colourReturns ? 1 : 0);
            // 4. The new world opens in the tree's gesture. 5. The colour follows.
            openWorld(host.gesture, next, part(time, 2.6, 3.85));
            showRings(next, part(time, 4, 4.8), 1.1);
            showTitle(time, 3.5);
        },
    };
};

/**
 * Moves the main light of the new stage to where it is while the tree has its size: the new world opens there.
 * @param view - The new stage
 * @param size - The tree's size
 */
export const placeLight = (view: StageView, size: number): void => {
    view.light = [mix(view.foot[0], view.light[0], size), mix(view.foot[1], view.light[1], size)];
};
