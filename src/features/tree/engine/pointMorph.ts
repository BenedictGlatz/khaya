// The change of the great moon tree, from 5 to 20 and to 50 years: every shape wanders point by point
// to its counterpart, the foot first and the tips last. Drawn as SVG.
import type { MorphData, Point } from '../data/treeData.types';
import { contourPath } from './contour';
import { at, clamp, mix, smooth, unpackPoints } from './maths';
import { LIGHT_TONES } from './palette';
import { pointAtSize, setClip } from './stageView';
import type { StageChange } from './stageChange';
import type { ChangeTimes, LightEdge, Transformation, TreePainter } from './transformation';
import { clipTo, leavingContours, outsideOf, painterLayer, risingContours, stepValue } from './transformation';

const FROM = 1.35;
const WAY_SECONDS = 2.15;
// The tips set out this much later than the foot.
const LATEST_START = 0.55;
const LENGTH = WAY_SECONDS + LATEST_START;
const TIMES: ChangeTimes = {
    from: FROM, length: LENGTH, colour: [3.62, 5.05], opening: [2.7, 4.05], rings: [4.6, 5.4], title: 3.9, farCrowns: [3.3, 4.6], fill: [0.55, 1.4], end: 5.4,
};
const NEVER = -9;
let painterCount = 0;

interface MovingShape {
    tone: string;
    count: number;
    before: Float32Array;
    after: Float32Array;
    /** Each point's distance from the foot. */
    distance: Float32Array;
    /** Set for a shape without a counterpart: it buds at a point and grows. */
    bud?: { from: Point; to: Point; size: number; angle: number };
}

const readShape = ([tone, before, after]: MorphData, { old, next, oldSize, nextSize }: StageChange): MovingShape => {
    const target = unpackPoints(after);
    const origin = typeof before === 'string' ? unpackPoints(before) : null;
    const count = target.length / 2;
    const shape: MovingShape = { tone, count, before: new Float32Array(2 * count), after: new Float32Array(2 * count), distance: new Float32Array(count) };
    for (let index = 0; index < count; index += 1) {
        const to = pointAtSize(next, nextSize, at(target, 2 * index), at(target, 2 * index + 1));
        shape.after.set(to, 2 * index);
        if (origin) shape.before.set(pointAtSize(old, oldSize, at(origin, 2 * index), at(origin, 2 * index + 1)), 2 * index);
        shape.distance[index] = Math.hypot(to[0] - next.foot[0], to[1] - next.foot[1]);
    }
    if (typeof before !== 'string') {
        const [x, y, size, degrees, endX, endY] = before;
        const to = pointAtSize(next, nextSize, endX, endY);
        shape.bud = {
            from: pointAtSize(old, oldSize, x, y), to,
            size: (size * old.scale * oldSize) / (next.scale * nextSize), angle: (degrees * Math.PI) / 180,
        };
        shape.distance.fill(Math.hypot(to[0] - next.foot[0], to[1] - next.foot[1]) * 0.8);
    }
    return shape;
};

const createSvgPainter = (shapes: readonly MovingShape[], tones: Readonly<Record<string, string>>, pathsAt: (time: number) => string[]): TreePainter => {
    const element = painterLayer();
    const id = `tree-moving-shapes-${(painterCount += 1)}`;
    // The same drawing three times: full, and twice see-through for the soft steps at the edge.
    element.innerHTML = `<svg><g id="${id}">${shapes.map(({ tone }) => `<path fill="${tones[tone]}"/>`).join('')}</g></svg>`
        + `<svg><use href="#${id}"/></svg><svg><use href="#${id}"/></svg>`;
    const copies = [...element.children] as HTMLElement[];
    copies.forEach((copy, index) => { copy.style.cssText = `width:100%;height:100%;overflow:visible;opacity:${[1, 0.45, 0.3][index]}`; });
    const paths = [...element.querySelectorAll('path')];
    let drawnTime = -1;
    return {
        element,
        draw: (time) => {
            if (time === drawnTime) return;
            drawnTime = time;
            pathsAt(time).forEach((path, index) => paths[index]?.setAttribute('d', path));
        },
        showRising: (edge: LightEdge) => risingContours(edge.share).forEach(({ limit }, index) =>
            setClip(copies[index], clipTo(contourPath(edge.grid, edge.field, edge.share ? limit : NEVER)))),
        showAll: () => copies.forEach((copy, index) => setClip(copy, index ? 'inset(100%)' : 'none')),
        showLeaving: (edge: LightEdge) => leavingContours(edge.share).forEach(({ limit }, index) =>
            setClip(copies[index], `path(evenodd,"${outsideOf(edge, limit)}")`)),
    };
};

/**
 * Prepares the change point by point.
 * @param change - The two stages
 * @param data - The shapes and their counterparts
 * @returns Its times, its painter and how the moon moves
 */
export const createPointMorph = (change: StageChange, data: readonly MorphData[]): Transformation => {
    const { old, next } = change;
    const shapes = data.map((shape) => readShape(shape, change));
    const farthest = shapes.reduce((most, shape) => shape.distance.reduce((a, b) => Math.max(a, b), most), 1);
    const wayAt = (time: number, distance: number): number => smooth(clamp((time - FROM - (LATEST_START * distance) / farthest) / WAY_SECONDS));
    const moved = new Float32Array(2 * Math.max(...shapes.map(({ count }) => count)));

    const move = (shape: MovingShape, time: number): void => {
        const { bud, before, after, distance, count } = shape;
        if (bud) {
            const way = wayAt(time, at(distance, 0));
            const size = mix(bud.size, 1, way);
            const angle = bud.angle * (1 - way);
            const cos = Math.cos(angle) * size;
            const sin = Math.sin(angle) * size;
            const middleX = mix(bud.from[0], bud.to[0], way);
            const middleY = mix(bud.from[1], bud.to[1], way);
            for (let index = 0; index < count; index += 1) {
                const x = at(after, 2 * index) - bud.to[0];
                const y = at(after, 2 * index + 1) - bud.to[1];
                moved[2 * index] = middleX + x * cos - y * sin;
                moved[2 * index + 1] = middleY + x * sin + y * cos;
            }
            return;
        }
        for (let index = 0; index < count; index += 1) {
            const way = wayAt(time, at(distance, index));
            moved[2 * index] = mix(at(before, 2 * index), at(after, 2 * index), way);
            moved[2 * index + 1] = mix(at(before, 2 * index + 1), at(after, 2 * index + 1), way);
        }
    };

    // The tree never gets lower: where the crown would sink on the way, it stretches by that little. Worked out ahead.
    const topAt = (time: number): number => {
        let top = 1e9;
        for (const shape of shapes) {
            if (shape.tone === 'moon') continue;
            move(shape, time);
            for (let index = 1; index < 2 * shape.count; index += 2) top = Math.min(top, at(moved, index));
        }
        return top;
    };
    const groundAt = (time: number): number => mix(old.foot[1], next.foot[1], wayAt(time, 0));
    const steps = 48;
    const startHeight = old.foot[1] - topAt(FROM);
    const endHeight = Math.max(startHeight, next.foot[1] - topAt(TIMES.end));
    const stretch = Array.from({ length: steps + 1 }, (_, step) => {
        const time = FROM + (LENGTH * step) / steps;
        return Math.max(1, mix(startHeight, endHeight, smooth(step / steps)) / (groundAt(time) - topAt(time)));
    });
    stretch[0] = 1;
    stretch[steps] = 1;
    for (let round = 0; round < 3; round += 1) {
        for (let step = 1; step < steps; step += 1) stretch[step] = Math.max(at(stretch, step), (at(stretch, step - 1) + at(stretch, step) + at(stretch, step + 1)) / 3);
    }

    const pathsAt = (time: number): string[] => {
        const factor = stepValue(stretch, clamp((time - FROM) / LENGTH));
        const ground = groundAt(time);
        return shapes.map((shape) => {
            move(shape, time);
            let path = '';
            for (let index = 0; index < shape.count; index += 1) {
                const y = at(moved, 2 * index + 1);
                path += `${index ? 'L' : 'M'}${at(moved, 2 * index).toFixed(1)} ${(y < ground ? ground - (ground - y) * factor : y).toFixed(1)}`;
            }
            return `${path}z`;
        });
    };
    return { times: TIMES, painter: createSvgPainter(shapes, LIGHT_TONES[next.seed], pathsAt), moonWay: (time) => wayAt(time, farthest * 0.35) };
};
