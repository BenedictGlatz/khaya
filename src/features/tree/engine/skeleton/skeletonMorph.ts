// The change along the skeleton: limbs, roots and curls turn and grow, leaves and lanterns go with
// them. Never two trees at once, and never a fade from one to the other.
import type { SkeletonData } from '../../data/treeData.types';
import { createCanvasPainter } from '../canvasPainter';
import { at, clamp, mix, part, sampleAt, smooth } from '../maths';
import { LIGHT_TONES } from '../palette';
import type { StageChange } from '../stageChange';
import type { Transformation } from '../transformation';
import type { DrawItem } from './drawOrder';
import { drawOrder } from './drawOrder';
import { hangLanterns, pairShapes, shapeOutline } from './handShapes';
import { createLimbMover, limbOutline } from './limbMotion';
import type { Limb } from './limbs';
import { pairLimbs } from './limbs';
import type { MorphPlan } from './morphPlans';
import { OLD_TIMES, YOUNG_TIMES } from './morphPlans';
import type { MovingPart } from './parts';
import { prepareParts } from './parts';
import { createPlacement } from './placement';
import { createPartArt } from './partArt';
import { skeletonOnScreen } from './screenSkeleton';

const FIRST_OLD_STAGE = 7;
// From this stage on the leaves are so many that they are drawn once as pictures and then only moved.
const LEAVES_AS_PICTURES_FROM = 8;
const ZOOM_STEPS = 40;
const MOST_ZOOM = 1.3;
const FOOT_WALKS = [0, 0.75] as const;

const holeOutline = ({ x, y, count }: Limb, from: number): string => {
    let path = '';
    for (let index = Math.round(from * (count - 1)); index < count; index += 1) path += `${path ? 'L' : 'M'}${at(x, index).toFixed(1)} ${at(y, index).toFixed(1)}`;
    return `${path}z`;
};

// How far a part reaches above its middle, read from its outline.
const reachAbove = (item: MovingPart): number => {
    if (item.above === undefined) {
        const points = item.fills[0]?.path.match(/-?[\d.]+ -?[\d.]+/g) ?? ['0 0'];
        item.above = Math.max(...points.map((point) => -Number(point.split(' ')[1])));
    }
    return item.above;
};

/**
 * Prepares the change along the skeleton.
 * @param change - The two stages
 * @param before - The old stage's skeleton
 * @param after - The new stage's skeleton
 * @param plan - The direction of the change
 * @returns Its times, its painter and how the moon moves
 */
export const createSkeletonMorph = (change: StageChange, before: SkeletonData, after: SkeletonData, plan: MorphPlan): Transformation => {
    const { old, next, oldSize, nextSize } = change;
    const times = plan.times ?? (next.stage < FIRST_OLD_STAGE ? YOUNG_TIMES : OLD_TIMES);
    const oldSkeleton = skeletonOnScreen(old, oldSize, before);
    const newSkeleton = skeletonOnScreen(next, nextSize, after);
    const limbs = pairLimbs(oldSkeleton, newSkeleton, plan);
    const { moveAll } = createLimbMover(limbs, plan.sitsOn !== undefined);
    const parts = prepareParts(oldSkeleton, newSkeleton, limbs, moveAll, plan);
    const shapes = pairShapes(plan, oldSkeleton, newSkeleton);
    const hooks = hangLanterns(plan, shapes, parts, oldSkeleton, newSkeleton);
    const items = drawOrder({ seed: next.seed, plan, limbs, parts, shapes, hooks });
    const placeOf = createPlacement(plan, parts, hooks);
    const tones = LIGHT_TONES[next.seed];
    const art = createPartArt(tones, plan.shapes !== undefined);

    // The view zooms in just as much as the tree on the screen would get lower on the way.
    const footAt = (p: number): number => mix(old.foot[1], next.foot[1], smooth(part(p, ...FOOT_WALKS)));
    const heightAt = (p: number): number => {
        moveAll(p);
        let top = 1e9;
        let bottom = 0;
        for (const limb of limbs.ordered) {
            for (let index = 0; index < limb.count; index += 1) {
                const left = at(limb.left, index);
                const right = at(limb.right, index);
                if (left + right <= 1) continue;
                top = Math.min(top, at(limb.y, index) - Math.max(left, right) * 0.9);
                bottom = Math.max(bottom, at(limb.y, index));
            }
        }
        for (const item of items) {
            if (item.kind !== 'part' || item.partKind !== 'clump') continue;
            const [, y, size] = placeOf(item.part, 'clump', p);
            if (size > 0.05) top = Math.min(top, y - reachAbove(item.part) * size);
        }
        const above = footAt(p) - top;
        // Of a young tree the whole picture counts, with its roots.
        return next.stage < FIRST_OLD_STAGE ? above + (bottom - footAt(p)) : above;
    };
    const heights = Array.from({ length: ZOOM_STEPS + 1 }, (_, step) => heightAt(step / ZOOM_STEPS));
    const highest = Math.max(at(heights, 0), at(heights, ZOOM_STEPS));
    let soFar = 0;
    const zoom = heights.map((height) => {
        soFar = Math.min(Math.max(soFar, height), highest);
        return clamp(soFar / height, 1, MOST_ZOOM);
    });
    zoom[ZOOM_STEPS] = 1;
    for (let round = 0; round < 4; round += 1) {
        for (let step = ZOOM_STEPS - 1; step > 0; step -= 1) zoom[step] = Math.max(at(zoom, step), (at(zoom, step - 1) + at(zoom, step) + at(zoom, step + 1)) / 3);
    }

    const drawItem = (item: DrawItem, p: number, pen: CanvasRenderingContext2D): void => {
        const fill = (path: string, tone: string): void => {
            if (!path) return;
            pen.fillStyle = tones[tone] ?? '';
            pen.fill(new Path2D(path));
        };
        switch (item.kind) {
            case 'limb': fill(limbOutline(item.limb), item.limb.tone); break;
            case 'hole': fill(holeOutline(item.limb, item.from), 'sky'); break;
            case 'shape': fill(shapeOutline(item.shape, p), item.shape.tone); break;
            case 'shade': fill(item.shape.shadedEdge, 'shade'); break;
            case 'thread': {
                const { hookX, hookY, x, y } = hooks.hangingAt(item.lantern, p);
                const half = Math.max(0.8, next.scale * nextSize * 1.6);
                if (y - hookY > 1) fill(`M${hookX - half} ${hookY}L${hookX + half} ${hookY}L${x + half} ${y}L${x - half} ${y}z`, 'thread');
                break;
            }
            case 'part': {
                const [x, y, size] = placeOf(item.part, item.partKind, p);
                if (size > 0.004) art.draw(pen, item.part, x, y, size);
            }
        }
    };
    const painter = createCanvasPainter(next.width, next.height, {
        prepare: (pixelRatio) => {
            for (const item of items) if (item.kind === 'part') art.prepare(item.part, item.partKind === 'clump' && next.stage >= LEAVES_AS_PICTURES_FROM ? pixelRatio : null);
        },
        draw: (time, pen) => {
            const p = part(time, times.from, times.from + times.length);
            moveAll(p);
            const factor = sampleAt(zoom, p);
            const x = mix(old.foot[0], next.foot[0], smooth(part(p, ...FOOT_WALKS)));
            const y = footAt(p);
            pen.translate(x, y);
            pen.scale(factor, factor);
            pen.translate(-x, -y);
            for (const item of items) drawItem(item, p, pen);
        },
    });
    return { times, painter, moonWay: (time) => smooth(part(time, times.from, times.from + times.length * 0.8)) };
};
