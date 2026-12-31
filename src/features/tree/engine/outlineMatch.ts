// How the old tree's outline lies in the new one, for the change by outline. Trees stand foot on
// foot and keep their size. A seed stays where it lies: the view only steps back once the shoot is out of it.
import type { TreeSeed } from '@core/tree';
import type { Point } from '../data/treeData.types';
import { fieldValueAt } from './contour';
import { at, clamp, mix } from './maths';
import { pointAtSize } from './stageView';
import type { StageView } from './stageView';

// The seed in the first two stages: the middle of its ground, and its width.
const SEED_PLACE: Record<TreeSeed, readonly [first: readonly [number, number, number], second: readonly [number, number, number]]> = {
    moon: [[207, 352, 165], [229, 432, 122]],
    curl: [[231, 322, 167], [234, 443, 138]],
    lantern: [[230, 330, 160], [228, 475, 112]],
};

/** The match of two outlines. */
export interface OutlineMatch {
    /** For each cell of the new stage when it appears, 0 to 1. */
    growth: Float32Array;
    /** For each cell of the old stage how long it stays, 0 to 1. */
    leftover: Float32Array;
    /** Moves both trees: `walk` from the old foot to the new one, `zoom` away from the seed. */
    place: (walk: number, zoom: number) => void;
}

/**
 * Works out how two stages lie over each other.
 * @param change - The stages and the tree's size in each
 * @param change.old - The old stage
 * @param change.next - The new stage
 * @param change.oldSize - The tree's size in the old stage
 * @param change.nextSize - The tree's size in the new stage
 * @returns The match
 */
export const createOutlineMatch = ({ old, next, oldSize, nextSize }: { old: StageView; next: StageView; oldSize: number; nextSize: number }): OutlineMatch => {
    const fromSeed = next.stage === 2;
    const [firstSeed, secondSeed] = SEED_PLACE[old.seed];
    const oldPlace = fromSeed ? pointAtSize(old, oldSize, firstSeed[0], firstSeed[1]) : old.foot;
    const nextPlace = fromSeed ? pointAtSize(next, nextSize, secondSeed[0], secondSeed[1]) : next.foot;
    const ratio = fromSeed ? (secondSeed[2] * next.scale * nextSize) / (firstSeed[2] * old.scale * oldSize) : 1;

    const cellOnScreen = (view: StageView, size: number, column: number, row: number): Point =>
        pointAtSize(view, size, view.fields.x + column * view.fields.cell, view.fields.y + row * view.fields.cell);
    // The distance to the other tree's outline, at a point of the screen.
    const distanceTo = (view: StageView, size: number, x: number, y: number): number => {
        const { fields, foot, scale } = view;
        const column = ((foot[0] + (x - foot[0]) / size - view.toX(0)) / scale - fields.x) / fields.cell;
        const row = ((foot[1] + (y - foot[1]) / size - view.toY(0)) / scale - fields.y) / fields.cell;
        return fieldValueAt(fields, fields.distance, column, row);
    };

    const after = next.fields;
    const growth = new Float32Array(after.reach.length);
    const outside = new Float32Array(after.reach.length);
    let farthest = 1;
    for (let row = 0; row < after.rows; row += 1) {
        for (let column = 0; column < after.columns; column += 1) {
            const [x, y] = cellOnScreen(next, nextSize, column, row);
            const index = row * after.columns + column;
            outside[index] = distanceTo(old, oldSize, oldPlace[0] + (x - nextPlace[0]) / ratio, oldPlace[1] + (y - nextPlace[1]) / ratio) * old.scale * oldSize * ratio;
            if (at(after.distance, index) < 0) farthest = Math.max(farthest, at(outside, index));
        }
    }
    // Half of it goes by the way along the wood, half by the distance from the old outline.
    let latest = 0;
    for (let index = 0; index < growth.length; index += 1) {
        growth[index] = 0.5 * at(after.reach, index) + 0.5 * Math.max(-0.3, at(outside, index) / farthest);
        if (at(after.distance, index) < after.cell && at(outside, index) > -4) latest = Math.max(latest, at(growth, index));
    }
    for (let index = 0; index < growth.length; index += 1) growth[index] = at(growth, index) / (latest * 1.03);

    const before = old.fields;
    const leftover = new Float32Array(before.reach.length);
    let most = 1;
    for (let row = 0; row < before.rows; row += 1) {
        for (let column = 0; column < before.columns; column += 1) {
            const [x, y] = cellOnScreen(old, oldSize, column, row);
            const index = row * before.columns + column;
            leftover[index] = distanceTo(next, nextSize, nextPlace[0] + (x - oldPlace[0]) * ratio, nextPlace[1] + (y - oldPlace[1]) * ratio) * next.scale * nextSize;
            if (at(before.distance, index) < before.cell) most = Math.max(most, at(leftover, index));
        }
    }
    const [top, bottom] = old.data.extent;
    for (let index = 0; index < leftover.length; index += 1) {
        const y = before.y + Math.floor(index / before.columns) * before.cell;
        leftover[index] = (0.5 * at(leftover, index)) / most + 0.48 * clamp((y - top) / (bottom - top));
    }

    return {
        growth, leftover,
        place: (walk, zoom) => {
            const size = fromSeed ? mix(1 / ratio, 1, zoom) : 1;
            const share = fromSeed ? zoom : walk;
            const x = mix(oldPlace[0], nextPlace[0], share);
            const y = mix(oldPlace[1], nextPlace[1], share);
            const move = (element: HTMLElement, place: Point, scale: number): void => {
                element.style.transformOrigin = '0 0';
                element.style.transform = `translate(${x - place[0] * scale}px,${y - place[1] * scale}px) scale(${scale})`;
            };
            move(old.front, oldPlace, ratio * size);
            move(next.front, nextPlace, size);
        },
    };
};
