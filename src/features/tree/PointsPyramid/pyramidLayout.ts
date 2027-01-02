// Where the parts of the points pyramid lie (#623). Pure. Heights are those of the closed pyramid; an open drawer only
// moves what is below it, so nothing has to be drawn anew for it.
import { DRAWN_WIDTH, halfAt } from './cone';
import type { Cone } from './cone';
import type { LayerKey } from './pyramidDay';

/** Where the cone begins; the glow reaches above it. */
export const CONE_TOP = 30;
/** Height of the tip with the bonus. */
export const TIP_HEIGHT = 80;
/** Space between two layers. */
export const LAYER_GAP = 5;
/** Height of the foundation's blocks. */
export const FOUNDATION_HEIGHT = 84;
/** Room under a layer's own height for its lower line, which hangs down in the middle. */
export const SAG_ROOM = 16;

const SLOPE = 0.428;
const HEAD = 16;
const BOW = 10;
// On a wide screen it stays as big as on a large phone.
const WIDEST = 430;

const LAYER_HEIGHTS: Record<LayerKey, number> = { contacts: 48, sleep: 52, food: 56, movement: 66 };
const ALL_LAYERS = Object.values(LAYER_HEIGHTS).reduce((sum, height) => sum + height + LAYER_GAP, 0);

/** The rows of a drawer, and the corners of it and of them. */
export const DRAWER = { rowHeight: 34, rowStep: 37, trayRadius: 14, rowRadius: 10 } as const;
const TRAY_INSET = 5;
const ROW_INSET = 8;
// Under a wide layer the drawer comes out from behind it, its flanks going straight on.
const BEHIND = { trayTop: -12, rowsTop: 6, below: 11 } as const;
// A narrow layer leaves no room for words: its drawer is a slab of its own under it, this wide to each side.
// Its lines hang down further than those of the narrower layers around it: hence the small gap above and the larger one below.
const SLAB = { trayTop: 1, rowsTop: 9, below: 18 } as const;
// What of that room lies under the slab.
const SLAB_CLEARANCE = 4;
const SLAB_HALF = 150;
const NARROWEST_BEHIND = 130;

/** A layer's place. */
export interface PlacedLayer {
    key: LayerKey;
    y: number;
    height: number;
}

/** Where everything lies. */
export interface PyramidLayout {
    cone: Cone;
    layers: PlacedLayer[];
    /** Where the foundation begins. */
    foundationY: number;
}

/**
 * Places the layers. Those that are left out leave their height to the others, so that the foundation is always as wide as the sheet.
 * @param screenWidth - The width of the sheet
 * @param keys - The layers from the tip down
 * @returns Their places
 */
export const pyramidLayout = (screenWidth: number, keys: readonly LayerKey[]): PyramidLayout => {
    const width = Math.min(screenWidth, WIDEST);
    const cone: Cone = { centre: width / 2, top: CONE_TOP, scale: width / DRAWN_WIDTH, slope: SLOPE, head: HEAD, bow: BOW };
    const drawn = keys.reduce((sum, key) => sum + LAYER_HEIGHTS[key], 0);
    const stretch = drawn > 0 ? (ALL_LAYERS - keys.length * LAYER_GAP) / drawn : 1;
    let y = CONE_TOP + TIP_HEIGHT + LAYER_GAP;
    const layers = keys.map((key): PlacedLayer => {
        const layer = { key, y, height: LAYER_HEIGHTS[key] * stretch };
        y += layer.height + LAYER_GAP;
        return layer;
    });
    return { cone, layers, foundationY: y };
};

/** A drawer's shape. Its heights begin at the lower line of its layer. */
export interface DrawerLayout {
    tray: Cone;
    rows: Cone;
    /** Where the tray begins; above 0 it lies behind the layer. */
    trayTop: number;
    /** Where the tray ends. */
    trayBottom: number;
    /** Where the first row begins. */
    rowsTop: number;
    /** What it adds to the pyramid's height. */
    height: number;
}

/**
 * The drawer under a layer.
 * @param cone - The pyramid
 * @param lower - The height of the layer's lower line
 * @param rowCount - How many rows it holds
 * @returns Its shape
 */
export const drawerLayout = (cone: Cone, lower: number, rowCount: number): DrawerLayout => {
    const straight = halfAt(cone, lower) - TRAY_INSET * cone.scale;
    const isBehind = straight >= NARROWEST_BEHIND;
    const { trayTop, rowsTop, below } = isBehind ? BEHIND : SLAB;
    const half = isBehind ? straight : SLAB_HALF;
    const tubeOf = (width: number): Cone => ({ ...cone, top: 0, slope: 0, head: width / cone.scale });
    const height = rowCount * DRAWER.rowStep + below;
    return { tray: tubeOf(half), rows: tubeOf(half - ROW_INSET * cone.scale), trayTop, trayBottom: isBehind ? height : height - SLAB_CLEARANCE, rowsTop, height };
};
