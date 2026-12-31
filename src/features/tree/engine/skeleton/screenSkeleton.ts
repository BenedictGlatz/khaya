// A stage's skeleton in points of the screen: limbs as centre lines with a width, and the parts that
// hang on them as outlines around their own middle.
import type { ShapeData, SkeletonData } from '../../data/treeData.types';
import { at, unpackPoints } from '../maths';
import { pointAtSize } from '../stageView';
import type { StageView } from '../stageView';

/** The centre line of a limb and its half widths to both sides. */
export interface LimbLine {
    parent: string | null;
    at: number;
    tone: string;
    knees: readonly number[];
    x: number[];
    y: number[];
    left: number[];
    right: number[];
}

/** An area of one colour. */
export interface Fill {
    path: string;
    tone: string;
    /** Set where a hole is cut out of the area. */
    hasHoles?: boolean;
}

/** A clump of leaves, a small thing or a wedge, before it is put into the movement. */
export interface HangingPart {
    name: string | null;
    parent: string;
    at: number;
    tone: string;
    x: number;
    y: number;
    radius: number;
    /** What it is drawn of, around its middle. */
    fills: Fill[];
    /** Whether a clump has patches in other tones, and how many. */
    patchCount: number;
}

/** An outline paired by hand. */
export interface HandShape {
    tone: string;
    points: Float32Array;
    isBand: boolean;
}

/** One stage's skeleton on the screen. */
export interface ScreenSkeleton {
    limbs: Record<string, LimbLine>;
    clumps: HangingPart[];
    things: HangingPart[];
    wedges: HangingPart[];
    crowns: SkeletonData['crowns'];
    shapesBefore: Record<string, HandShape>;
    shapesAfter: Record<string, HandShape>;
}

/**
 * Brings a skeleton onto the screen.
 * @param view - The stage
 * @param size - The tree's size
 * @param data - The skeleton
 * @returns The same in points of the screen
 */
export const skeletonOnScreen = (view: StageView, size: number, data: SkeletonData): ScreenSkeleton => {
    const scale = view.scale * size;
    const onScreen = (x: number, y: number): [number, number] => pointAtSize(view, size, x, y);
    const outlinePath = (packed: string, middleX: number, middleY: number): string => {
        const points = unpackPoints(packed);
        let path = '';
        for (let index = 0; index < points.length; index += 2) {
            const [x, y] = onScreen(at(points, index), at(points, index + 1));
            path += `${index ? 'L' : 'M'}${(x - middleX).toFixed(1)} ${(y - middleY).toFixed(1)}`;
        }
        return `${path}z`;
    };
    const readLimb = ([parent, place, tone, packed, knees]: SkeletonData['limbs'][string]): LimbLine => {
        const points = unpackPoints(packed);
        const limb: LimbLine = { parent, at: place, tone, knees, x: [], y: [], left: [], right: [] };
        for (let index = 0; index < points.length / 4; index += 1) {
            const [x, y] = onScreen(at(points, 4 * index), at(points, 4 * index + 1));
            limb.x.push(x);
            limb.y.push(y);
            limb.left.push(at(points, 4 * index + 2) * scale);
            limb.right.push(at(points, 4 * index + 3) * scale);
        }
        return limb;
    };
    const readShape = ([tone, packed, isBand]: ShapeData): HandShape => {
        const points = unpackPoints(packed);
        for (let index = 0; index < points.length; index += 2) points.set(onScreen(at(points, index), at(points, index + 1)), index);
        return { tone, points, isBand: isBand === 1 };
    };
    const mapValues = <From, To>(record: Record<string, From>, change: (value: From) => To): Record<string, To> =>
        Object.fromEntries(Object.entries(record).map(([name, value]) => [name, change(value)]));

    return {
        limbs: mapValues(data.limbs, readLimb),
        clumps: data.clumps.map(([name, parent, place, tone, lightTone, dataX, dataY, radius, outlines, lights, patches]) => {
            const [x, y] = onScreen(dataX, dataY);
            const joined = (paths: string[]): string => paths.map((path) => outlinePath(path, x, y)).join('');
            const fills: Fill[] = [{ path: joined(outlines), tone }];
            if (lights.length) fills.push({ path: joined(lights), tone: lightTone });
            for (const [patchTone, paths] of patches) fills.push({ path: joined(paths), tone: patchTone, hasHoles: true });
            return { name, parent, at: place, tone, x, y, radius: radius * scale, fills, patchCount: patches.length };
        }),
        things: data.things.map(([name, parent, place, tone, dataX, dataY, radius, outlines]) => {
            const [x, y] = onScreen(dataX, dataY);
            return { name, parent, at: place, tone, x, y, radius: radius * scale, fills: [{ path: outlines.map((path) => outlinePath(path, x, y)).join(''), tone }], patchCount: 0 };
        }),
        wedges: data.wedges.map(([parent, place, tone, outline]) => {
            const points = unpackPoints(outline);
            const count = points.length / 2;
            let x = 0;
            let y = 0;
            for (let index = 0; index < points.length; index += 2) {
                const [pointX, pointY] = onScreen(at(points, index), at(points, index + 1));
                x += pointX;
                y += pointY;
            }
            x /= count;
            y /= count;
            return { name: null, parent, at: place, tone, x, y, radius: 0, fills: [{ path: outlinePath(outline, x, y), tone }], patchCount: 0 };
        }),
        crowns: data.crowns,
        shapesBefore: mapValues(data.shapesBefore, readShape),
        shapesAfter: mapValues(data.shapesAfter, readShape),
    };
};
