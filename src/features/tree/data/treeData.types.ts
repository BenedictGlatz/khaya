// What a tree's data file holds (`<seed>.generated.json`, written by scripts/tree/exportTree.js).
// Lengths are points of the original drawings; the engine turns them into points of the screen.
// Lists of numbers that would be long as text are base64: whole numbers of 16 bits, eighths of a point.

/** Small SVG drawings behind everything: the sky's light, the moon's halo and the moon. */
export type DrawingLayer = 'sky' | 'halo' | 'moon';
/** Pictures (WebP): what stands behind, the tree itself, what is in front of it, and the tree as one flat shape of light. */
export type PictureLayer = 'farCrowns' | 'farTrees' | 'land' | 'tree' | 'clouds' | 'craft' | 'glow';
/** One layer of a stage. */
export type LayerName = DrawingLayer | PictureLayer;

/** The bundled pictures of one stage, as Metro's asset numbers. */
export type StagePictures = Partial<Record<PictureLayer, number>>;

/** A point: x, y. */
export type Point = [x: number, y: number];

/** One stage: where its layers lie and how it stands on the screen. */
export interface StageData {
    /** Left, top and width of each layer. */
    boxes: Partial<Record<LayerName, [x: number, y: number, width: number]>>;
    drawings: Partial<Record<DrawingLayer, string>>;
    /** Where the original drawing begins, and how wide it is. */
    originX: number;
    width: number;
    /** Where the trunk meets the ground: the tree grows from here. */
    foot: Point;
    /** The lights of the tree; the first is its main one. */
    lights: [x: number, y: number, radius: number, inFront: 0 | 1][];
    /** The share of the way up at which the crown begins. */
    crownAt: number;
    /** Highest and lowest point of the tree. */
    extent: [top: number, bottom: number];
    /** The coarse grid the two fields below are measured on. */
    grid: [x: number, y: number, cell: number, columns: number, rows: number];
    /** For each cell the way from the foot through wood and leaves, as base64 bytes. */
    reach: string;
    /** For each cell the distance to the tree's outline, negative inside, as base64 bytes. */
    distance: string;
    /** The part of the drawing that must be on the screen. */
    crop: [left: number, right: number, top: number, bottom: number];
    /** Set where the tree is shown whole instead: its edges, the share of the screen it takes, and how far down the free room it stands. */
    whole?: { edges: [left: number, right: number, top: number, bottom: number]; share: [width: number, height: number]; down: number };
}

/** A limb: what it grows on (null for the first), where on it (0 to 1), its tone, its centre line with both half widths, and where it bends. */
export type LimbData = [parent: string | null, at: number, tone: string, points: string, knees: number[]];
/** A clump of leaves: name, what it grows on, tones, middle, size, outline, light side, and patches in other tones. */
export type ClumpData = [
    name: string, parent: string, at: number, tone: string, lightTone: string, x: number, y: number, radius: number,
    outlines: string[], lights: string[], patches: [tone: string, outlines: string[]][],
];
/** A small thing: a star, a lantern, the moon. */
export type ThingData = [name: string, parent: string, at: number, tone: string, x: number, y: number, radius: number, outlines: string[]];
/** A small piece that fills the gap between two limbs. */
export type WedgeData = [parent: string, at: number, tone: string, outline: string];
/** An outline paired by hand with the one of the next stage; a band has two edges and pushes forward along its middle. */
export type ShapeData = [tone: string, points: string, isBand?: 0 | 1];

/** One stage taken apart into limbs and what hangs on them. */
export interface SkeletonData {
    limbs: Record<string, LimbData>;
    clumps: ClumpData[];
    things: ThingData[];
    wedges: WedgeData[];
    /** Crowns around a curl: the limb, and where on it the curl begins. */
    crowns: Record<string, [limb: string, from: number]>;
    /** Shapes as they are when the change from this stage begins, and when the change to it ends. */
    shapesBefore: Record<string, ShapeData>;
    shapesAfter: Record<string, ShapeData>;
}

/** How a part without a counterpart enters: where it buds, how large and turned, and the middle it ends at. */
export type Bud = [x: number, y: number, size: number, degrees: number, endX: number, endY: number];
/** One shape that moves point by point to its counterpart of the next stage. */
export type MorphData = [tone: string, before: string | Bud, after: string];

/** Everything drawn of one tree but its pictures, by the stage's number. */
export interface TreeData {
    stages: Record<string, StageData>;
    skeletons: Record<string, SkeletonData>;
    morphs: Record<string, MorphData[]>;
}
