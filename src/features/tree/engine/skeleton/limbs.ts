// Pairs the limbs of the old stage with those of the new one. A limb is moved by the direction and the
// length of its pieces, so a curl rolls up instead of being pulled out of shape.
import { at, betweenMarks, sampleAt } from '../maths';
import type { Span } from '../transformation';
import type { MorphPlan } from './morphPlans';
import type { LimbLine, ScreenSkeleton } from './screenSkeleton';

/** A limb at one end of the movement: where it begins, and the direction and length of each piece. */
export interface LimbPose {
    x: number;
    y: number;
    left: number[];
    right: number[];
    angles: number[];
    lengths: number[];
    knees: readonly number[];
}

/** What happens to a limb: it is in both stages, it grows, or it draws back. */
export type LimbFate = 'stays' | 'grows' | 'leaves';

/** A limb in movement. */
export interface Limb {
    name: string;
    fate: LimbFate;
    parent: string | null;
    /** Where on its parent it sits. */
    at: number;
    /** Whether that place is measured on the parent as it was in the old stage. */
    isAtOldPlace: boolean;
    tone: string;
    depth: number;
    window: Span;
    rolls: boolean;
    isLeaf: boolean;
    /** Leaves in an arc swell along the twig. */
    swells: boolean;
    count: number;
    /** Where it bends, between the old and the new marks. Only for a limb in both stages with as many bends. */
    knees: number[] | null;
    before: LimbPose | null;
    after: LimbPose | null;
    /** How far from its place on the parent it was drawn, at both ends of the movement. */
    offset: readonly [beforeX: number, beforeY: number, afterX: number, afterY: number] | null;
    /** The limb at the moment last worked out. */
    x: Float32Array;
    y: Float32Array;
    left: Float32Array;
    right: Float32Array;
    /** The last direction of its line, for a piece too short to have one. */
    directionX: number;
    directionY: number;
}

/** All limbs of a change. */
export interface LimbSet {
    byName: Record<string, Limb>;
    /** Parents before children. */
    ordered: Limb[];
    /** Old limb: the name of the new limb it becomes. */
    successors: Record<string, string>;
}

/** The mark of an old limb without a counterpart. */
export const OLD_MARK = '*';

/**
 * Whether a limb is wood; stars count too, they sit in it.
 * @param tone - Its tone
 * @returns True for wood
 */
export const isWood = (tone: string): boolean => ['wood', 'woodLight', 'woodDark', 'star'].includes(tone);

const FULL_TURN = 2 * Math.PI;

const poseOf = (line: LimbLine, count: number, knees: number[] | null): LimbPose => {
    const xs: number[] = [];
    const ys: number[] = [];
    const pose: LimbPose = { x: 0, y: 0, left: [], right: [], angles: [], lengths: [], knees: line.knees };
    for (let index = 0; index < count; index += 1) {
        let place = index / (count - 1);
        if (knees) place = betweenMarks(knees, line.knees, place);
        xs.push(sampleAt(line.x, place));
        ys.push(sampleAt(line.y, place));
        pose.left.push(sampleAt(line.left, place));
        pose.right.push(sampleAt(line.right, place));
    }
    for (let index = 0; index < count - 1; index += 1) {
        const dx = at(xs, index + 1) - at(xs, index);
        const dy = at(ys, index + 1) - at(ys, index);
        let angle = Math.atan2(dy, dx);
        if (index) {
            // Directions go on without a jump, however often the limb winds round.
            const previous = at(pose.angles, index - 1);
            while (angle - previous > Math.PI) angle -= FULL_TURN;
            while (angle - previous < -Math.PI) angle += FULL_TURN;
        }
        pose.angles.push(angle);
        pose.lengths.push(Math.hypot(dx, dy));
    }
    pose.x = at(xs, 0);
    pose.y = at(ys, 0);
    return pose;
};

const windowOf = (limb: Limb): Span => {
    if (limb.fate === 'stays') return [0.04 * limb.depth, 0.74 + 0.05 * Math.min(3, limb.depth)];
    if (limb.fate === 'grows') return [0.22 + 0.1 * limb.depth, 0.7 + 0.06 * Math.min(4, limb.depth)];
    return limb.isLeaf ? [0.24, 0.62] : [0, 0.5];
};

const setUpLimb = (limb: Limb, before: LimbLine | null, after: LimbLine | null, plan: MorphPlan): void => {
    limb.rolls = (plan.rolls ?? []).includes(limb.name);
    limb.isLeaf = limb.name.startsWith('leaf');
    limb.swells = limb.name.startsWith('crownArc') && !limb.name.endsWith(OLD_MARK);
    limb.window = plan.limbs?.[limb.name] ?? windowOf(limb);
    limb.count = Math.max(before?.x.length ?? 0, after?.x.length ?? 0);
    if (before && after && before.knees.length === after.knees.length) limb.knees = before.knees.map((knee, index) => (knee + at(after.knees, index)) / 2);
    limb.before = before && poseOf(before, limb.count, limb.knees);
    limb.after = after && poseOf(after, limb.count, limb.knees);
    if (limb.before && limb.after) {
        // Of all ways to turn from one direction to the other it takes the shortest.
        const half = limb.count >> 1;
        const mean = (angles: number[]): number => angles.slice(0, half).reduce((sum, angle) => sum + angle, 0) / half;
        const turns = Math.round((mean(limb.before.angles) - mean(limb.after.angles)) / FULL_TURN) * FULL_TURN;
        limb.after.angles = limb.after.angles.map((angle) => angle + turns);
    }
    limb.x = new Float32Array(limb.count);
    limb.y = new Float32Array(limb.count);
    limb.left = new Float32Array(limb.count);
    limb.right = new Float32Array(limb.count);
};

const newLimb = (name: string, fate: LimbFate, line: Pick<LimbLine, 'parent' | 'at' | 'tone'>): Limb => ({
    name, fate, parent: line.parent, at: line.at, isAtOldPlace: false, tone: line.tone, depth: 0, window: [0, 1], rolls: false, isLeaf: false, swells: false,
    count: 0, knees: null, before: null, after: null, offset: null,
    x: new Float32Array(), y: new Float32Array(), left: new Float32Array(), right: new Float32Array(), directionX: 0, directionY: 0,
});

/**
 * Pairs the limbs of two stages.
 * @param before - The old skeleton
 * @param after - The new skeleton
 * @param plan - The direction of the change
 * @returns The limbs, ready to be moved
 */
export const pairLimbs = (before: ScreenSkeleton, after: ScreenSkeleton, plan: MorphPlan): LimbSet => {
    const same = plan.same ?? {};
    const successors: Record<string, string> = {};
    for (const name of Object.keys(after.limbs)) {
        const oldName = same[name] ?? name;
        if (before.limbs[oldName] && !successors[oldName]) successors[oldName] = name;
    }
    const byName: Record<string, Limb> = {};
    const lines: Record<string, { before: LimbLine | null; after: LimbLine | null }> = {};
    for (const [name, line] of Object.entries(after.limbs)) {
        const oldName = same[name] ?? name;
        const twin = plan.twinOf?.[name];
        const old = twin ? before.limbs[twin] : successors[oldName] === name ? before.limbs[oldName] : undefined;
        byName[name] = newLimb(name, old ? 'stays' : 'grows', line);
        lines[name] = { before: old ?? null, after: line };
    }
    const root = Object.keys(after.limbs)[0] ?? null;
    for (const [oldName, line] of Object.entries(before.limbs)) {
        if (successors[oldName]) continue;
        const name = `${oldName}${OLD_MARK}`;
        const successor = line.parent ? successors[line.parent] : undefined;
        const parent = plan.sitsOn?.[oldName] ?? (line.parent ? successor ?? `${line.parent}${OLD_MARK}` : root);
        const limb = newLimb(name, 'leaves', { parent, at: line.parent ? line.at : 0, tone: line.tone });
        limb.isAtOldPlace = successor !== undefined;
        byName[name] = limb;
        lines[name] = { before: line, after: null };
    }
    const depthOf = (limb: Limb): number => {
        const parent = limb.parent ? byName[limb.parent] : undefined;
        return parent ? 1 + depthOf(parent) : 0;
    };
    for (const limb of Object.values(byName)) {
        limb.depth = depthOf(limb);
        setUpLimb(limb, lines[limb.name]?.before ?? null, lines[limb.name]?.after ?? null, plan);
    }
    return { byName, successors, ordered: Object.values(byName).sort((a, b) => a.depth - b.depth) };
};
