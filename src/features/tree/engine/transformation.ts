// The frame of every change in which the tree itself is redrawn: light fills the old tree, a painter
// moves the drawing from old to new, the new world opens, and colour rises from the foot.
import type { Grid } from './contour';
import { contourPath } from './contour';
import { at, clamp, mix, part, smooth } from './maths';
import { EDGE_STEPS, EVERYWHERE, pointAtSize, setClip, setOpacity, showRings, showSize } from './stageView';
import type { StageView, ViewLayer } from './stageView';
import { GROWTH_SHOWN, WORLD_STILL } from './stageChange';
import type { StageChange } from './stageChange';
import type { Animation } from './watering';
import { openWorld } from './worldOpening';

/** From when to when, in seconds. */
export type Span = readonly [from: number, to: number];

/** When what happens in a change, in seconds. */
export interface ChangeTimes {
    /** Light fills the old tree. */
    fill: Span;
    /** The tree moves. */
    from: number;
    length: number;
    /** The new world opens. */
    opening: Span;
    /** The dark crowns far behind appear. */
    farCrowns: Span;
    /** Colour rises in the new tree. */
    colour: Span;
    rings: Span;
    title: number;
    end: number;
}

/** The moving edge between light and colour: a grid on the screen, the field it runs along, and how far it is. */
export interface LightEdge {
    grid: Grid;
    field: Float32Array;
    share: number;
}

/** Draws the tree made of light while it changes. */
export interface TreePainter {
    element: HTMLElement;
    /** Draws the moment, in seconds; the caller keeps it within the movement. */
    draw: (time: number) => void;
    /** The light rises: only what is below the edge shows. */
    showRising: (edge: LightEdge) => void;
    /** All of it shows. */
    showAll: () => void;
    /** The colour rises: only what is above the edge still shows. */
    showLeaving: (edge: LightEdge) => void;
}

/** What makes one change different from another. */
export interface Transformation {
    times: ChangeTimes;
    painter: TreePainter;
    /** How far the moon has wandered at a moment, 0 to 1. */
    moonWay: (time: number) => number;
}

/** The three contours of an edge: their limits, and how strongly what lies between them shows. */
export interface EdgeContour {
    limit: number;
    opacity: number;
}

/**
 * The contours of the rising light.
 * @param share - How far it is
 * @returns From the strongest to the weakest
 */
export const risingContours = (share: number): EdgeContour[] => EDGE_STEPS.map(({ from, to, opacity }) => ({ limit: mix(from, to, share), opacity }));

/**
 * The contours of the light that leaves: the strongest now runs ahead.
 * @param share - How far it is
 * @returns From the strongest to the weakest
 */
export const leavingContours = (share: number): EdgeContour[] =>
    [...EDGE_STEPS].reverse().map(({ from, to }, index) => ({ limit: mix(from, to, share), opacity: EDGE_STEPS[index]?.opacity ?? 0 }));

const MOVING_MOON_RADIUS: Record<number, number> = { 6: 58, 7: 101, 8: 77, 9: 69.7 };

const gridAtSize = (view: StageView, size: number): Grid => {
    const [left, top] = view.places.glow ?? [0, 0];
    return {
        ...view.glowGrid,
        x: view.foot[0] + (left + view.glowGrid.x - view.foot[0]) * size,
        y: view.foot[1] + (top + view.glowGrid.y - view.foot[1]) * size,
        cell: view.glowGrid.cell * size,
    };
};

// The moon is the anchor of its tree: it wanders and never leaves the sight. Its new halo goes with it.
const createMovingMoon = ({ old, next, oldSize, nextSize }: StageChange, wayAt: (time: number) => number): ((time: number) => void) | null => {
    const { moon, halo } = next.layers;
    const before = old.data.lights[0];
    const after = next.data.lights[0];
    if (!moon || !halo || !old.layers.moon || !before || !after) return null;
    const from = pointAtSize(old, oldSize, before[0], before[1]);
    const to = pointAtSize(next, nextSize, after[0], after[1]);
    const startSize = ((MOVING_MOON_RADIUS[old.stage] ?? 1) * old.scale * oldSize) / ((MOVING_MOON_RADIUS[next.stage] ?? 1) * next.scale * nextSize);
    // It lies in front of the world that opens, but behind the tree.
    const layer = document.createElement('div');
    layer.className = 'tree-layer';
    layer.append(halo, moon);
    next.front.parentNode?.insertBefore(layer, next.front);
    return (time) => {
        const way = wayAt(time);
        const size = mix(startSize, 1, way) * nextSize;
        for (const name of ['moon', 'halo'] as const) {
            const element = next.layers[name];
            const [left, top] = next.places[name] ?? [0, 0];
            const middleX = next.foot[0] + (to[0] - next.foot[0]) / nextSize - left;
            const middleY = next.foot[1] + (to[1] - next.foot[1]) / nextSize - top;
            if (!element) continue;
            element.style.transformOrigin = `${middleX}px ${middleY}px`;
            element.style.transform = `translate(${mix(from[0], to[0], way) - left - middleX}px,${mix(from[1], to[1], way) - top - middleY}px) scale(${size})`;
        }
        setOpacity(moon, smooth(part(time, 0.95, 1.4)));
        setOpacity(halo, smooth(part(time, 2.6, 4)));
    };
};

/**
 * Plays a change in which the tree is redrawn.
 * @param change - The two stages
 * @param transformation - Its times and its painter
 * @returns The animation
 */
export const transformationAnimation = (change: StageChange, { times, painter, moonWay }: Transformation): Animation => {
    const { host, old, next, oldSize, nextSize, water, showTitle, showGrowth } = change;
    if (next.layers.glow) next.front.insertBefore(painter.element, next.layers.glow);
    const oldGrid = gridAtSize(old, oldSize);
    const nextGrid = gridAtSize(next, nextSize);
    const moveMoon = createMovingMoon(change, moonWay);
    setOpacity(next.front, 1);
    setOpacity(next.layers.tree, 1);

    // The grid measured from the corner of one of the new stage's pictures.
    const gridInPicture = (layer: ViewLayer): Grid => {
        const [glowLeft, glowTop] = next.places.glow ?? [0, 0];
        const [left, top] = next.places[layer] ?? [0, 0];
        return { ...next.glowGrid, x: glowLeft + next.glowGrid.x - left, y: glowTop + next.glowGrid.y - top };
    };
    const showColour = (share: number): void => {
        for (const layer of ['tree', 'farTrees'] as const) {
            const picture = next.layers[layer];
            if (!picture) continue;
            if (share >= 1) setClip(picture, 'none');
            else if (share <= 0) setClip(picture, 'inset(100%)');
            else setClip(picture, clipTo(contourPath(gridInPicture(layer), next.fields.reach, mix(0.03, 1.4, share))));
        }
    };

    return {
        duration: times.end,
        draw: (time) => {
            water.draw(time);
            showGrowth(time, ...GROWTH_SHOWN);
            showSize(old, oldSize);
            showSize(next, nextSize);
            moveMoon?.(time);
            // 1. Light fills the old tree, and the world behind it becomes still.
            const still = smooth(part(time, ...WORLD_STILL));
            const filled = part(time, ...times.fill);
            const isOldVisible = time < times.fill[1];
            setOpacity(host.cover, still);
            old.back.style.visibility = still >= 1 ? 'hidden' : '';
            setOpacity(old.layers.clouds, 1 - still);
            setOpacity(old.layers.craft, 1 - still);
            setOpacity(old.layers.tree, isOldVisible ? 1 : 0);
            setOpacity(old.layers.farTrees, isOldVisible ? 1 : 0);
            // 2. One single movement from the old tree to the new one.
            painter.draw(clamp(time, times.from, times.from + times.length));
            // 3. While it comes to rest, the colour rises from the foot into the tips.
            const coloured = part(time, ...times.colour);
            if (filled < 1) painter.showRising({ grid: oldGrid, field: old.fields.reach, share: filled });
            else if (coloured > 0) painter.showLeaving({ grid: nextGrid, field: next.fields.reach, share: coloured });
            else painter.showAll();
            showColour(coloured);
            setOpacity(painter.element, coloured >= 1 ? 0 : 1);
            setOpacity(next.layers.farCrowns, smooth(part(time, ...times.farCrowns)));
            // 4. The new world opens in the tree's gesture.
            setOpacity(next.back, time > times.opening[0] - 0.1 ? 1 : 0);
            openWorld(host.gesture, next, part(time, ...times.opening));
            showRings(next, part(time, ...times.rings), 1.1);
            showTitle(time, times.title);
        },
    };
};

/**
 * A clip that shows what is inside a path.
 * @param path - The path; empty for nothing at all
 * @returns The CSS value
 */
export const clipTo = (path: string): string => (path ? `path("${path}")` : 'inset(100%)');

/**
 * Everything but the inside of a contour.
 * @param edge - The edge
 * @param limit - The contour's limit
 * @returns An SVG path, to be filled by the even-odd rule
 */
export const outsideOf = (edge: LightEdge, limit: number): string => `${EVERYWHERE}${contourPath(edge.grid, edge.field, limit)}`;

/**
 * Creates the layer a painter draws in.
 * @returns The element, as large as the scene
 */
export const painterLayer = (): HTMLElement => {
    const layer = document.createElement('div');
    layer.className = 'tree-layer';
    return layer;
};

/**
 * Finds the value of an evenly spaced list at a moment of a movement.
 * @param values - One value per step
 * @param share - How far the movement is
 * @returns The value there
 */
export const stepValue = (values: readonly number[], share: number): number => {
    const steps = values.length - 1;
    const index = Math.min(steps - 1, Math.floor(share * steps));
    return mix(at(values, index), at(values, index + 1), share * steps - index);
};
