// Shapes whose outlines were paired by hand, for the lantern tree's change to 20 and 50 years: its
// trunk winds around the sun. And the lanterns, which always hang on a point of those outlines.
import { at, clamp, mix, part, smooth } from '../maths';
import type { Span } from '../transformation';
import type { MorphPlan, ShapeWindow } from './morphPlans';
import type { MovingPart, PartSet } from './parts';
import type { HandShape, ScreenSkeleton } from './screenSkeleton';

/** An outline on its way to its counterpart. */
export interface MovingShape {
    name: string;
    tone: string;
    before: Float32Array;
    after: Float32Array;
    isBand: boolean;
    window: ShapeWindow;
    /** The shaded edge of a band, worked out with its outline. */
    shadedEdge: string;
}

/** Where a lantern hangs: its hook on the outline, and the lantern below it. */
export interface Hanging {
    hookX: number;
    hookY: number;
    x: number;
    y: number;
    size: number;
}

interface Hook {
    shape: MovingShape;
    index: number;
    window?: Span;
    /** From the point of the outline to the hook, and from the hook to the lantern. */
    before: readonly number[] | null;
    after: readonly number[];
}

/**
 * Pairs the shapes of a plan.
 * @param plan - The plan
 * @param before - The old skeleton
 * @param after - The new skeleton
 * @returns The shapes from back to front; null stands for the sun
 */
export const pairShapes = (plan: MorphPlan, before: ScreenSkeleton, after: ScreenSkeleton): (MovingShape | null)[] => {
    const pair = (name: string, from: HandShape | undefined, to: HandShape | undefined, window: ShapeWindow): MovingShape => {
        if (!from || !to) throw new Error(`The shape ${name} has no counterpart`);
        return { name, tone: to.tone, before: from.points, after: to.points, isBand: to.isBand, window, shadedEdge: '' };
    };
    return Object.entries(plan.shapes ?? {}).map(([name, window]) => (window ? pair(name, before.shapesBefore[name], after.shapesAfter[name], window) : null));
};

const wanderingOutline = ({ before, after }: MovingShape, share: number): string => {
    let path = '';
    for (let index = 0; index < after.length; index += 2) {
        path += `${index ? 'L' : 'M'}${mix(at(before, index), at(after, index), share).toFixed(1)} ${mix(at(before, index + 1), at(after, index + 1), share).toFixed(1)}`;
    }
    return `${path}z`;
};

/**
 * The outline of a shape at a moment. A band is only drawn as far as it has pushed forward.
 * @param shape - The shape; a band's shaded edge is set along the way
 * @param p - The moment, 0 to 1
 * @returns An SVG path
 */
export const shapeOutline = (shape: MovingShape, p: number): string => {
    const [from, to, pushFrom = 0, pushTo = 1] = shape.window;
    const share = smooth(part(p, from, to));
    if (!shape.isBand) return wanderingOutline(shape, share);
    const { before, after } = shape;
    const pointsPerEdge = after.length / 4;
    const pushed = smooth(part(p, pushFrom, pushTo));
    const tip = pushed * (pointsPerEdge - 1);
    shape.shadedEdge = '';
    if (pushed <= 0.002) return '';
    const value = (index: number): number => mix(at(before, index), at(after, index), share);
    let firstEdge = '';
    let secondEdge = '';
    let shade = '';
    for (let index = 0; index < pointsPerEdge; index += 1) {
        const place = Math.min(index, tip);
        const step = Math.min(pointsPerEdge - 2, Math.floor(place));
        const between = (offset: number): number => mix(value(2 * step + offset), value(2 * step + 2 + offset), place - step);
        const ax = between(0);
        const ay = between(1);
        const bx = between(2 * pointsPerEdge);
        const by = between(2 * pointsPerEdge + 1);
        const middleX = (ax + bx) / 2;
        const middleY = (ay + by) / 2;
        // Its tip is round while it is on its way.
        const round = Math.sqrt(1 - Math.pow(1 - clamp((tip - place) / (pointsPerEdge * 0.16)), 2));
        const width = pushed >= 1 ? 1 : mix(round, 1, smooth(part(pushed, 0.9, 1)));
        const near = (x: number, middle: number): string => (middle + (x - middle) * width).toFixed(1);
        firstEdge += `${index ? 'L' : 'M'}${near(ax, middleX)} ${near(ay, middleY)}`;
        secondEdge = `L${near(bx, middleX)} ${near(by, middleY)}${secondEdge}`;
        shade += `L${near(mix(bx, ax, 0.13), middleX)} ${near(mix(by, ay, 0.13), middleY)}`;
        if (index >= tip) break;
    }
    shape.shadedEdge = `M${(secondEdge + shade).slice(1)}z`;
    return `${firstEdge}${secondEdge}z`;
};

/** The lanterns' hooks. */
export interface Hooks {
    has: (part: MovingPart) => boolean;
    hangingAt: (part: MovingPart, p: number) => Hanging;
}

/**
 * Hangs every lantern on the closest point of an outline.
 * @param plan - The plan
 * @param shapes - The shapes
 * @param parts - The parts, among them the lanterns
 * @param before - The old skeleton
 * @param after - The new skeleton
 * @returns The hooks
 */
export const hangLanterns = (plan: MorphPlan, shapes: readonly (MovingShape | null)[], parts: PartSet, before: ScreenSkeleton, after: ScreenSkeleton): Hooks => {
    const hooks = new Map<MovingPart, Hook>();
    const closest = (x: number, y: number, stage: 'before' | 'after'): { shape: MovingShape; index: number } | null => {
        let distance = 1e9;
        let found: { shape: MovingShape; index: number } | null = null;
        for (const shape of shapes) {
            if (!shape || shape.isBand) continue;
            for (let index = 0; index < shape.after.length; index += 2) {
                const own = Math.hypot(at(shape[stage], index) - x, at(shape[stage], index + 1) - y);
                if (own < distance) {
                    distance = own;
                    found = { shape, index };
                }
            }
        }
        return found;
    };
    const hookOf = (skeleton: ScreenSkeleton, lantern: MovingPart): readonly [number, number] => {
        const thread = lantern.parent.startsWith('thread') ? skeleton.limbs[lantern.parent] : undefined;
        return thread ? [at(thread.x, 0), at(thread.y, 0)] : [lantern.x, lantern.y - lantern.radius * 0.8];
    };
    for (const lantern of plan.shapes ? parts.after.things : []) {
        if (!/^(lantern|light)/.test(lantern.name ?? '')) continue;
        const [x, y] = hookOf(after, lantern);
        const old = lantern.partner;
        const [oldX, oldY] = old ? hookOf(before, old) : [0, 0];
        const found = old ? closest(oldX, oldY, 'before') : closest(x, y, 'after');
        if (!found) continue;
        const { shape, index } = found;
        hooks.set(lantern, {
            shape, index, window: plan.hangs?.[lantern.name ?? ''],
            before: old ? [oldX - at(shape.before, index), oldY - at(shape.before, index + 1), old.x - oldX, old.y - oldY] : null,
            after: [x - at(shape.after, index), y - at(shape.after, index + 1), lantern.x - x, lantern.y - y],
        });
    }
    return {
        has: (lantern) => hooks.has(lantern),
        hangingAt: (lantern, p) => {
            const hook = hooks.get(lantern);
            if (!hook) return { hookX: 0, hookY: 0, x: 0, y: 0, size: 0 };
            const { shape, index, window, before: from, after: to } = hook;
            const share = smooth(part(p, shape.window[0], shape.window[1]));
            const letDown = window ? smooth(part(p, window[0], window[1])) : 1;
            const value = (place: number): number => (from ? mix(at(from, place), at(to, place), share) : at(to, place));
            const hookX = mix(at(shape.before, index), at(shape.after, index), share) + value(0);
            const hookY = mix(at(shape.before, index + 1), at(shape.after, index + 1), share) + value(1);
            const size = lantern.partner ? mix(lantern.partner.radius, lantern.radius, share) / lantern.radius : Math.min(1, letDown * 1.6);
            return { hookX, hookY, x: hookX + value(2) * letDown, y: hookY + value(3) * letDown, size };
        },
    };
};
