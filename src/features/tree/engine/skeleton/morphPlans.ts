// The direction of each change along the skeleton: who becomes whom, and when. All windows are shares
// of the movement, 0 to 1. Written by hand while looking at the pictures; the numbers have no other reason.
//
// Limbs, clumps and things are called as in the data files. A limb whose name ends in a star belongs
// to the old stage and has no counterpart in the new one: it draws back.
import type { TreeSeed } from '@core/tree';
import type { ChangeTimes, Span } from '../transformation';

/** A window of the movement; a band has a second one, in which it pushes forward along its middle. */
export type ShapeWindow = readonly [from: number, to: number, pushFrom?: number, pushTo?: number];

/** The direction of one change. */
export interface MorphPlan {
    /** Its own times, where the usual ones do not fit. */
    times?: ChangeTimes;
    /** New limb: the old limb it was, where the names differ. */
    same?: Readonly<Record<string, string>>;
    /** New limb: an old limb it starts from as a copy. */
    twinOf?: Readonly<Record<string, string>>;
    /** Old limb or thing: the new limb it sits on while it goes. */
    sitsOn?: Readonly<Record<string, string>>;
    /** When a limb moves. */
    limbs?: Readonly<Record<string, Span>>;
    /** Limbs that turn as a whole instead of from the foot to the tip. */
    rolls?: readonly string[];
    /** When new clumps swell up. */
    clumps?: Span;
    /** When old clumps, wedges and things without a counterpart go. */
    oldClumps?: Span;
    oldWedges?: Span;
    oldThings?: Span;
    /** The sky shows through the curls; the trunk's begins at this share of it. */
    hole?: number;
    /** The old tufts of the crown stay where they are until they are overgrown. */
    crownStays?: boolean;
    /** The crown grows as a whole: each clump knows its place in the old and in the new one. */
    wholeCrown?: boolean;
    /** Leaves at the sides slide out from behind the crown. */
    sideClumps?: boolean;
    /** Things that are left out. */
    without?: readonly string[];
    /** Shapes paired by hand that take the place of the wood, from back to front; 'sun' puts the sun among them. */
    shapes?: Readonly<Record<string, ShapeWindow | null>>;
    /** When a new lantern lets itself down. */
    hangs?: Readonly<Record<string, Span>>;
}

/** Times for the young stages, and for the trees from 20 years on. */
export const YOUNG_TIMES: ChangeTimes = {
    from: 1.15, length: 2.35, colour: [2.95, 4.1], opening: [2.05, 3.4], rings: [3.8, 4.7], title: 3.2, farCrowns: [3, 4], fill: [0.5, 1.15], end: 4.7,
};
/** Times for the changes to 20 and to 50 years. */
export const OLD_TIMES: ChangeTimes = {
    from: 1.35, length: 3.1, colour: [4.35, 5.6], opening: [2.9, 4.3], rings: [5.1, 6.2], title: 4.5, farCrowns: [3.9, 5.2], fill: [0.55, 1.35], end: 6.2,
};
// The seed opens: the shoot needs a moment longer.
const SPROUT_TIMES: ChangeTimes = {
    from: 1.15, length: 2.6, colour: [3.1, 4.3], opening: [2.45, 3.7], rings: [3.9, 4.8], title: 3.5, farCrowns: [3, 4], fill: [0.5, 1.15], end: 4.8,
};

/** The plans, by tree and the number of the new stage. Changes missing here move point by point (pointMorph.ts). */
export const MORPH_PLANS: Record<TreeSeed, Readonly<Record<number, MorphPlan>>> = {
    curl: {
        2: {
            times: SPROUT_TIMES, oldWedges: [0.08, 0.4],
            limbs: {
                trunk: [0, 0.78], leafL: [0.45, 0.85], leafR: [0.4, 0.85], lobeTL: [0.02, 0.5], lobeTR: [0.02, 0.5], lobeBL: [0.16, 0.62], lobeBR: [0.16, 0.62],
                tipL: [0.2, 0.6], tipR: [0.2, 0.6], 'lobeT*': [0.2, 0.6], 'stem*': [0.12, 0.46], 'leaf0*': [0.06, 0.36],
            },
        },
        3: { same: { rootL: 'root1', rootM2: 'root2', rootM: 'root3', rootShort: 'root5' } },
        4: { same: { armL: 'twigL', armR: 'twigR', rootM: 'rootM2', rootM2: 'rootM' }, clumps: [0.04, 0.3] },
        5: {},
        6: {},
        7: { clumps: [0.15, 0.5] },
        8: { hole: 0.2, clumps: [0.1, 0.42], limbs: { left: [0.12, 0.74], right: [0.36, 0.84] } },
        9: { crownStays: true, clumps: [0.1, 0.5], hole: 0.2, rolls: ['right'], limbs: { right: [0.08, 0.9] } },
    },
    moon: {
        2: {
            times: SPROUT_TIMES, oldWedges: [0.1, 0.5],
            limbs: { husk: [0.12, 0.7], trunk: [0, 0.8], leafL: [0.42, 0.85], leafR: [0.46, 0.88], 'stem*': [0.1, 0.42], 'leaf0*': [0.06, 0.36] },
        },
        3: {},
        4: { oldClumps: [0.4, 0.8], limbs: { crownArc: [0.06, 0.62], crownArcLight: [0.12, 0.68], crownArcTop: [0.2, 0.76] } },
        5: {},
        6: { limbs: { rootArc1: [0.6, 0.9], rootArc2: [0.65, 0.94], rootArc3: [0.7, 0.98] } },
        7: { limbs: { crownArcMid: [0.1, 0.75], rootArc4: [0.6, 0.88], rootArc5: [0.64, 0.92], rootArc6: [0.68, 0.96] } },
    },
    lantern: {
        2: {
            times: SPROUT_TIMES, same: { huskL: 'huskB' }, oldWedges: [0.02, 0.26],
            limbs: {
                trunk: [0, 0.78], calyx: [0.3, 0.7], leafL: [0.42, 0.85], leafR: [0.46, 0.88],
                'huskT*': [0.02, 0.36], 'stem*': [0.12, 0.46], 'stem2*': [0.1, 0.4],
            },
        },
        // The bud's stem becomes the twig that carries the light.
        3: {
            oldThings: [0.05, 0.3], oldWedges: [0, 0.2], same: { rootL: 'root1', rootM: 'root2', rootM2: 'root3', rootShort: 'root5' },
            twinOf: { armR: 'trunk' }, sitsOn: { light: 'armR', calyx: 'armR' },
            limbs: {
                armR: [0.1, 0.84], armL: [0.12, 0.8], leafL: [0.12, 0.84], leafR: [0.2, 0.84],
                'calyx*': [0.3, 0.75], 'huskL*': [0.04, 0.5], 'huskR*': [0.04, 0.5],
            },
        },
        4: { clumps: [0.04, 0.3] },
        5: {},
        6: {},
        7: {},
        8: {
            wholeCrown: true, clumps: [0.12, 0.5], without: ['crack', 'gap1', 'gap2'],
            shapes: { glow: [0, 0.84], core: [0, 0.84], top: [0.04, 0.88] }, hangs: { lantern4: [0.72, 0.96] },
        },
        // The strand of the old trunk goes on turning around the sun; the rest closes the trunk, so the sky never shows through.
        9: {
            wholeCrown: true, sideClumps: true, oldThings: [0.1, 0.4], clumps: [0.14, 0.55], without: ['crack9', 'gap9', 'crack', 'gap1', 'gap2'],
            shapes: {
                roof: [0, 0.84], wall: [0, 0.84], glow: [0, 0.84], seam: [0.12, 0.84], behind: [0, 0.84, -0.25, 0.56], sun: null,
                web2: [0, 0.84, -0.14, 0.16], arm2: [0.04, 0.84, 0.6, 0.88], core: [0, 0.84], web1: [0, 0.84, -0.14, 0.16],
                twig: [0.04, 0.84, 0.64, 0.9], band1: [0.04, 0.84, 0.02, 0.5], band2: [0, 0.84, -2, -1], top: [0, 0.84], edge: [0, 0.84, -2, -1],
            },
            limbs: { strand2: [0.02, 0.52], strand: [0.14, 0.8], twig: [0.58, 0.88], arm2: [0.55, 0.85], 'branch*': [0.1, 0.5] },
            hangs: { lantern5: [0.84, 0.98], lantern6: [0.86, 1], lantern7: [0.78, 0.96], lantern8: [0.8, 0.98] },
        },
    },
};
