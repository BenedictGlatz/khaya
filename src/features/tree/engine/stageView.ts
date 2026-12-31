// One stage on the screen: the landscape behind, the tree in front, all in points of the screen.
import type { TreeSeed } from '@core/tree';
import type { LayerName, Point, StageData } from '../data/treeData.types';
import type { Grid, TreeFields } from './contour';
import { contourPath } from './contour';
import type { Placement } from './layout';
import { clamp, easeOut, mix } from './maths';
import type { PictureUrl } from './treePictures';

/** The tree as a flat shape of light lies in the page three times: once full, twice see-through for a soft edge. */
const GLOW_COPIES = ['glow', 'glow2', 'glow3'] as const;
/** A layer in the page. */
export type ViewLayer = LayerName | (typeof GLOW_COPIES)[number];

interface Ring {
    element: HTMLElement;
    fromFootX: number;
    fromFootY: number;
}

/** One stage on the screen. */
export interface StageView {
    seed: TreeSeed;
    stage: number;
    data: StageData;
    scale: number;
    width: number;
    height: number;
    /** Where the trunk meets the ground: the tree grows from here. */
    foot: Point;
    toX: (x: number) => number;
    toY: (y: number) => number;
    layers: Partial<Record<ViewLayer, HTMLImageElement>>;
    /** Left and top of each layer. */
    places: Partial<Record<ViewLayer, Point>>;
    back: HTMLElement;
    front: HTMLElement;
    rings: Ring[];
    fields: TreeFields;
    /** The fields' grid, measured from the corner of the glow. */
    glowGrid: Grid;
    /** The main light. */
    light: Point;
    /** Where the water lands: how low, and how far to both sides of the foot. */
    landing: { y: number; spread: number };
    /** The size the tree was last shown in. */
    size: number;
}

/** What a stage is built from. */
export interface StageViewParts {
    seed: TreeSeed;
    stage: number;
    data: StageData;
    fields: TreeFields;
    /** The whole scene, also what lies below the room the stage was placed in. */
    width: number;
    height: number;
    placement: Placement;
    urlOf: PictureUrl;
    /** Plane and rocket keep below this line on the right, where the water drop is. */
    dropBottom: number;
}

const BACK_BEFORE_RINGS: readonly LayerName[] = ['sky', 'halo', 'moon'];
const BACK_AFTER_RINGS: readonly LayerName[] = ['farCrowns', 'farTrees', 'land'];
// The seed's ground, where water on the seed lands, in points of the drawing.
const SEED_GROUND = 172;
const DROP_SPACE = 104;

const layerElement = (parent: HTMLElement): HTMLElement => {
    const created = document.createElement('div');
    created.className = 'tree-layer';
    parent.append(created);
    return created;
};

/**
 * Builds a stage into the page.
 * @param parts - The stage and the room it has
 * @param backParent - Where the landscape goes
 * @param frontParent - Where the tree goes
 * @returns The stage's view
 */
export const buildStageView = (parts: StageViewParts, backParent: HTMLElement, frontParent: HTMLElement): StageView => {
    const { seed, stage, data, fields, width, height, placement, urlOf } = parts;
    const { scale } = placement;
    const toX = (x: number): number => placement.x + x * scale;
    const toY = (y: number): number => placement.y + y * scale;
    const foot: Point = [toX(data.foot[0]), toY(data.foot[1])];
    const back = layerElement(backParent);
    const front = layerElement(frontParent);
    const layers: StageView['layers'] = {};
    const places: StageView['places'] = {};
    const rings: Ring[] = [];

    const place = (layer: LayerName, parent: HTMLElement, name: ViewLayer = layer): void => {
        const box = data.boxes[layer];
        const url = urlOf(stage, layer);
        if (!box || !url) return;
        const picture = new Image();
        const left = toX(box[0]);
        const top = toY(box[1]);
        picture.alt = '';
        picture.decoding = 'sync';
        picture.src = url;
        Object.assign(picture.style, { left: `${left}px`, top: `${top}px`, width: `${box[2] * scale}px`, transformOrigin: `${foot[0] - left}px ${foot[1] - top}px` });
        parent.append(picture);
        layers[name] = picture;
        places[name] = [left, top];
    };
    const placeRings = (inFront: 0 | 1): void => {
        for (const [x, y, radius, isFront] of data.lights) {
            if (isFront !== inFront) continue;
            const element = document.createElement('div');
            element.className = 'tree-ring';
            const size = radius * scale * 0.66;
            Object.assign(element.style, {
                left: `${toX(x) - size}px`, top: `${toY(y) - size}px`, width: `${2 * size}px`, height: `${2 * size}px`,
                boxShadow: `0 0 0 ${size * 0.36}px var(--tree-shine),0 0 0 ${size * 0.8}px var(--tree-shine-rim)`,
            });
            (inFront ? front : back).append(element);
            rings.push({ element, fromFootX: toX(x) - foot[0], fromFootY: toY(y) - foot[1] });
        }
    };

    for (const layer of BACK_BEFORE_RINGS) place(layer, back);
    placeRings(0);
    for (const layer of BACK_AFTER_RINGS) place(layer, back);
    // On a high screen the ground goes on below its picture.
    const { land } = layers;
    land?.addEventListener('load', () => {
        const bottom = (places.land?.[1] ?? 0) + ((data.boxes.land?.[2] ?? 0) * scale * land.naturalHeight) / land.naturalWidth;
        if (bottom >= height) return;
        const ground = document.createElement('div');
        ground.className = 'tree-ground';
        land.before(ground);
    });
    place('tree', front);
    for (const copy of GLOW_COPIES) place('glow', front, copy);
    place('clouds', front);
    place('craft', front);
    placeRings(1);

    // Plane and rocket make room for the water drop.
    const craftPlace = places.craft;
    const craftWidth = (data.boxes.craft?.[2] ?? 0) * scale;
    if (layers.craft && craftPlace && craftPlace[1] < parts.dropBottom && craftPlace[0] + craftWidth > width - DROP_SPACE) {
        craftPlace[1] = parts.dropBottom;
        layers.craft.style.top = `${parts.dropBottom}px`;
    }
    const [glowLeft, glowTop] = places.glow ?? [0, 0];
    for (const copy of GLOW_COPIES) setOpacity(layers[copy], 0);
    if (layers.tree) layers.tree.style.willChange = 'transform';
    const mainLight = data.lights[0] ?? [0, 0, 0, 0];
    return {
        seed, stage, data, scale, width, height, foot, toX, toY, layers, places, back, front, rings, fields,
        glowGrid: { x: toX(fields.x) - glowLeft, y: toY(fields.y) - glowTop, cell: fields.cell * scale, columns: fields.columns, rows: fields.rows },
        light: [toX(mainLight[0]), toY(mainLight[1])],
        // On a seed the water lands on the ground above it, else beside the trunk.
        landing: {
            y: stage === 1 ? toY(SEED_GROUND) : foot[1] + 6 * scale * (stage > 5 ? 2 : 1),
            spread: stage === 1 ? 60 * scale : Math.min(width * 0.3, (stage > 5 ? 190 : 100) * scale),
        },
        size: 1,
    };
};

/**
 * Sets how see-through an element is.
 * @param element - The element; nothing happens where there is none
 * @param opacity - 0 to 1
 */
export const setOpacity = (element: HTMLElement | undefined, opacity: number): void => {
    if (element) element.style.opacity = String(opacity);
};

/**
 * Cuts an element out along a path.
 * @param element - The element; nothing happens where there is none
 * @param clip - A CSS `clip-path`, or 'none'
 */
export const setClip = (element: HTMLElement | undefined, clip: string): void => {
    if (!element) return;
    element.style.setProperty('-webkit-clip-path', clip);
    element.style.clipPath = clip;
};

/**
 * Where a point of the drawing is while the tree has a size, which it takes from its foot.
 * @param view - The stage
 * @param size - The tree's size
 * @param x - The point in the drawing
 * @param y - The point in the drawing
 * @returns The point on the screen
 */
export const pointAtSize = (view: StageView, size: number, x: number, y: number): Point => [
    view.foot[0] + (view.toX(x) - view.foot[0]) * size,
    view.foot[1] + (view.toY(y) - view.foot[1]) * size,
];

/** How a tree is stretched and leans while it moves. */
export interface TreePose {
    wide?: number;
    high?: number;
    /** Degrees. */
    lean?: number;
}

/**
 * Shows the tree in a size.
 * @param view - The stage
 * @param size - The size
 * @param pose - Its width and height, when they differ from the size, and how far it leans
 */
export const showSize = (view: StageView, size: number, pose: TreePose = {}): void => {
    const { wide = size, high = size, lean = 0 } = pose;
    const { layers } = view;
    const transform = `rotate(${lean}deg) scale(${wide},${high})`;
    for (const layer of [layers.tree, layers.glow, layers.glow2, layers.glow3, layers.farCrowns, layers.farTrees]) if (layer) layer.style.transform = transform;
    for (const layer of [layers.sky, layers.halo, layers.moon]) if (layer) layer.style.transform = `scale(${size})`;
    view.size = size;
};

/**
 * Lets rings of light swell and fade around the tree's lights, one after the other.
 * @param view - The stage
 * @param share - How far, 0 to 1
 * @param strength - How bright
 */
export const showRings = (view: StageView, share: number, strength = 1): void => {
    view.rings.forEach(({ element, fromFootX, fromFootY }, index) => {
        const own = clamp(share * 1.25 - (index * 0.25) / view.rings.length);
        const brightness = own <= 0 || own >= 1 ? 0 : Math.sin(Math.PI * Math.pow(own, 0.7));
        setOpacity(element, Math.min(1, brightness * 0.5 * strength));
        element.style.transform = `translate(${fromFootX * (view.size - 1)}px,${fromFootY * (view.size - 1)}px) scale(${mix(0.8, 1.22, easeOut(own))})`;
    });
};

/** A part of the glow: shown between two values of a field, null meaning without an end, and how strongly. */
export type GlowStep = readonly [from: number | null, to: number | null, opacity: number];
/** The whole tree in light. */
export const FULL_GLOW: GlowStep = [null, null, 1];
const NO_GLOW: GlowStep = [null, null, 0];
/** Around the whole picture, with room for whatever is cut out of it. */
export const EVERYWHERE = 'M-999-999H2999V2999H-999z';

/**
 * Shows the tree as light, in up to three steps.
 * @param view - The stage
 * @param steps - The steps
 * @param field - The field the steps go by; the way from the foot when left out
 */
export const showGlow = (view: StageView, steps: readonly GlowStep[], field: Float32Array = view.fields.reach): void => {
    GLOW_COPIES.forEach((copy, index) => {
        const picture = view.layers[copy];
        const [from, to, opacity] = steps[index] ?? NO_GLOW;
        setOpacity(picture, opacity);
        if (!opacity) return;
        const outer = to === null ? '' : contourPath(view.glowGrid, field, to);
        const inner = from === null ? '' : contourPath(view.glowGrid, field, from);
        if (to !== null && !outer) setOpacity(picture, 0);
        else if (!outer && !inner) setClip(picture, 'none');
        else setClip(picture, `path(evenodd,"${outer || EVERYWHERE}${inner}")`);
    });
};

/** The moving edge of light: three contours running ahead of each other, from the foot (0) to the tips (1), and their strength. */
export const EDGE_STEPS = [
    { from: -0.12, to: 1.25, opacity: 1 },
    { from: -0.05, to: 1.32, opacity: 0.45 },
    { from: 0.02, to: 1.39, opacity: 0.3 },
] as const;

/**
 * The light rising in the tree.
 * @param share - How far, 0 to 1
 * @returns The steps for `showGlow`
 */
export const risingGlow = (share: number): GlowStep[] => {
    if (share >= 1) return [FULL_GLOW];
    if (share <= 0) return [];
    return EDGE_STEPS.map(({ from, to, opacity }) => [null, mix(from, to, share), opacity]);
};

/**
 * The light giving the tree's colours back, from the foot up.
 * @param share - How far, 0 to 1
 * @returns The steps for `showGlow`
 */
export const leavingGlow = (share: number): GlowStep[] => {
    if (share <= 0) return [FULL_GLOW];
    if (share >= 1) return [];
    // The last contour is now the strong one: the full light ends first where the colour is far ahead.
    return EDGE_STEPS.map((_, index) => {
        const { from, to } = EDGE_STEPS[EDGE_STEPS.length - 1 - index] ?? EDGE_STEPS[0];
        return [mix(from, to, share), null, EDGE_STEPS[index]?.opacity ?? 0];
    });
};
