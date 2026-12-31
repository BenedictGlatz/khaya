// Where a stage stands on the screen, and how large the tree is within it. Pure sums, no drawing.
import { progressInStage, stageAt } from '@core/tree';
import type { StageData } from '../data/treeData.types';
import { at, mix } from './maths';

/** The room the scene has, in points. */
export interface SceneFrame {
    width: number;
    height: number;
    /** Where the texts at the top begin, below the status bar. */
    headerTop: number;
}

/** How the original drawing lies on the screen: its scale, and where its corner is. */
export interface Placement {
    scale: number;
    x: number;
    y: number;
}

/** The tree's size at the beginning and at the end of a stage, as a share of the drawing's. */
export type StageSize = readonly [start: number, end: number];

const LAST = 9;
// Scenes up to this height get smaller texts, and so less room for them.
const LOW_SCENE = 640;
// At the beginning of a stage the tree is this large, measured by its end.
const START_SHARE = 0.95;

/**
 * Fits a stage's drawing between the texts at the top and at the bottom.
 * @param data - The stage
 * @param frame - The room there is
 * @returns Where the drawing lies
 */
export const placeStage = (data: StageData, frame: SceneFrame): Placement => {
    const { width, height } = frame;
    const isLow = height <= LOW_SCENE;
    const extraTop = frame.headerTop - (isLow ? 10 : 14);
    const top = (isLow ? 92 : 104) + extraTop;
    const bottom = isLow ? 58 : 76;
    const room = height - top - bottom - 8;
    if (data.whole) {
        // Young trees and the seed are shown whole, in the middle.
        const { edges: [left, right, upper, lower], share, down } = data.whole;
        const scale = Math.min((width * share[0]) / (right - left), (room * share[1]) / (lower - upper));
        return {
            scale,
            x: width / 2 - ((left + right) / 2) * scale + data.originX * scale,
            y: top + 8 + (room - (lower - upper) * scale) * down - upper * scale,
        };
    }
    // Large trees fill the screen from side to side; only their most important part must be in it.
    const [left, right, upper, lower] = data.crop;
    const scale = Math.max(width / data.width, Math.min(width / (right - left), room / (lower - upper)));
    const rest = height - top - bottom - (lower - upper) * scale;
    const free = Math.max(8, Math.min(height * 0.06, rest * 0.4));
    return {
        scale,
        x: Math.min(0, Math.max(width - data.width * scale, width / 2 - ((left + right) / 2) * scale)),
        y: top + free - upper * scale,
    };
};

/**
 * The size of the tree at the beginning and the end of every stage, so that no stage begins lower
 * than the one before ended. Both count: the height above the ground (from the sprout on) and the
 * height with the roots.
 * @param stages - The tree's stages, by number
 * @param frame - The room there is
 * @returns Beginning and end by the stage's number; index 0 is unused
 */
export const stageSizes = (stages: Record<string, StageData>, frame: SceneFrame): StageSize[] => {
    const measures = Array.from({ length: LAST + 1 }, (_, stage) => {
        const data = stages[stage];
        if (!data) return { above: 0, below: 0, room: 0 };
        const { scale, y } = placeStage(data, frame);
        const [top, bottom] = data.extent;
        return { above: (data.foot[1] - top) * scale, below: (bottom - data.foot[1]) * scale, room: frame.height - y - data.foot[1] * scale };
    });
    // The roots only count as far as they are on the screen.
    const visible = (measure: { above: number; below: number; room: number }, size: number): number =>
        measure.above * size + Math.min(measure.room, measure.below * size);
    const sizes: StageSize[] = [];
    sizes[LAST] = [1, 1];
    for (let stage = LAST - 1; stage > 0; stage -= 1) {
        const nextStart = sizes[stage + 1]?.[0] ?? 1;
        const own = measures[stage];
        const next = measures[stage + 1];
        let size = 1;
        if (own && next) {
            while (size > 0.3 && (visible(own, size) > visible(next, nextStart) || (stage > 1 && own.above * size > next.above * nextStart))) size -= 0.002;
        }
        sizes[stage] = [size * START_SHARE, size];
    }
    return sizes;
};

/**
 * The tree's size at a height.
 * @param heightCm - The height in centimetres
 * @param sizes - What `stageSizes` worked out
 * @returns The size as a share of the drawing's
 */
export const sizeAtHeight = (heightCm: number, sizes: readonly StageSize[]): number => {
    const stage = stageAt(heightCm);
    if (stage === LAST) return 1;
    const [start, end] = sizes[stage] ?? [1, 1];
    return mix(start, end, progressInStage(heightCm));
};

/**
 * How far a young stage is moved up, so that a tree shown smaller still stands in the middle.
 * @param data - The stage
 * @param stage - Its number
 * @param scale - The drawing's scale on the screen
 * @param sizes - What `stageSizes` worked out
 * @returns The points to move it up by
 */
export const liftOfStage = (data: StageData, stage: number, scale: number, sizes: readonly StageSize[]): number => {
    if (stage === 1) return 0;
    const end = sizes[stage]?.[1] ?? 1;
    return (1 - end) * (data.foot[1] - at(data.boxes.glow ?? [], 1)) * scale * 0.5;
};
