// What hangs on the limbs: clumps of leaves, small things and wedges. Each is held at a point of a
// limb or in the middle of a crown, and those with the same name in both stages belong together.
import { at, clamp } from '../maths';
import type { Span } from '../transformation';
import type { LimbSet } from './limbs';
import { limbOfOld, pointOnLimb } from './limbMotion';
import type { ScreenPoint } from './limbMotion';
import type { MorphPlan } from './morphPlans';
import type { HangingPart, ScreenSkeleton } from './screenSkeleton';

/** A part in movement. */
export interface MovingPart extends HangingPart {
    isNew: boolean;
    /** Its place seen from its anchor, in its own stage. */
    fromAnchorX: number;
    fromAnchorY: number;
    /** Where the anchor of a new part is when the movement begins. */
    firstAnchor: ScreenPoint;
    /** The same part in the other stage. */
    partner?: MovingPart;
    /** An old clump without a partner moves into this new one, which grows over it. */
    joins?: MovingPart;
    /** When it moves or swells up. */
    window: Span;
    /** Slides out from behind the crown. */
    fromBehind: boolean;
    /** The sun among the shapes paired by hand. */
    isAmongShapes: boolean;
    /** How far it reaches above its middle. */
    above?: number;
}

/** The parts of both stages. */
export interface PartSet {
    before: { clumps: MovingPart[]; things: MovingPart[]; wedges: MovingPart[] };
    after: { clumps: MovingPart[]; things: MovingPart[]; wedges: MovingPart[] };
    /** Where the anchor of a part is now. */
    anchorOf: (part: MovingPart, isNew: boolean) => ScreenPoint;
    /** How wide a crown was before, measured by how wide it will be. */
    crownRatio: (crown: string) => number;
}

/**
 * Whether a part hangs in a crown, not on a limb.
 * @param parent - What it hangs on
 * @returns True for a crown
 */
export const isCrown = (parent: string): boolean => ['crown', 'leftCrown', 'rightCrown'].includes(parent);

const toMovingPart = (part: HangingPart, isNew: boolean): MovingPart =>
    ({ ...part, isNew, fromAnchorX: 0, fromAnchorY: 0, firstAnchor: [0, 0], window: [0, 1], fromBehind: false, isAmongShapes: false });

/**
 * Prepares the parts of a change.
 * @param before - The old skeleton
 * @param after - The new skeleton
 * @param limbs - The limbs
 * @param moveAll - Brings the limbs to a moment
 * @param plan - The direction of the change
 * @returns The parts, each with its anchor, its partner and its window
 */
export const prepareParts = (before: ScreenSkeleton, after: ScreenSkeleton, limbs: LimbSet, moveAll: (p: number) => void, plan: MorphPlan): PartSet => {
    const isKept = (part: HangingPart): boolean => !plan.without?.includes(part.name ?? '');
    const old = {
        clumps: before.clumps.map((part) => toMovingPart(part, false)),
        things: before.things.filter(isKept).map((part) => toMovingPart(part, false)),
        wedges: before.wedges.map((part) => toMovingPart(part, false)),
    };
    const next = {
        clumps: after.clumps.map((part) => toMovingPart(part, true)),
        things: after.things.filter(isKept).map((part) => toMovingPart(part, true)),
        wedges: after.wedges.map((part) => toMovingPart(part, true)),
    };

    // The middle of a crown is the middle of the curl it sits around.
    const crownMiddle = (crown: string): ScreenPoint | null => {
        const [limbName, from] = after.crowns[crown] ?? before.crowns[crown] ?? ['', 0];
        const limb = limbs.byName[limbName];
        if (!limb) return null;
        if (limb.fate === 'grows') return [at(limb.x, 0), at(limb.y, 0)];
        let x = 0;
        let y = 0;
        let count = 0;
        for (let index = Math.round(from * (limb.count - 1)); index < limb.count; index += 1) {
            x += at(limb.x, index);
            y += at(limb.y, index);
            count += 1;
        }
        return [x / count, y / count];
    };
    const anchorOf = (part: MovingPart, isNew: boolean): ScreenPoint => {
        if (isCrown(part.parent)) return crownMiddle(after.crowns[part.parent] ? part.parent : 'crown') ?? [0, 0];
        const seat = isNew ? undefined : plan.sitsOn?.[part.name ?? ''];
        const limb = isNew ? limbs.byName[part.parent] : seat ? limbs.byName[seat] : limbOfOld(limbs, part.parent);
        return limb ? pointOnLimb(limb, part.at, isNew) : [0, 0];
    };
    const crownWidth = (clumps: readonly MovingPart[], crown: string, middle: ScreenPoint): number => {
        const own = clumps.filter((clump) => clump.parent === crown);
        return own.length ? own.reduce((sum, clump) => sum + Math.hypot(clump.x - middle[0], clump.y - middle[1]), 0) / own.length : 1;
    };
    const crownWidths: Record<string, { before: number; after: number }> = {};
    const setAnchor = (part: MovingPart): void => {
        const [x, y] = anchorOf(part, part.isNew);
        part.fromAnchorX = part.x - x;
        part.fromAnchorY = part.y - y;
    };

    moveAll(0);
    [...old.clumps, ...old.things, ...old.wedges].forEach(setAnchor);
    for (const part of [...next.clumps, ...next.things, ...next.wedges]) part.firstAnchor = anchorOf(part, true);
    for (const crown of Object.keys({ ...before.crowns, ...after.crowns })) {
        const middle = before.crowns[crown] ? crownMiddle(crown) : null;
        crownWidths[crown] = { before: middle ? crownWidth(old.clumps, crown, middle) : 0, after: 0 };
    }
    moveAll(1);
    [...next.clumps, ...next.things, ...next.wedges].forEach(setAnchor);
    for (const [crown, widths] of Object.entries(crownWidths)) {
        const middle = after.crowns[crown] ? crownMiddle(crown) : null;
        widths.after = middle ? crownWidth(next.clumps, crown, middle) : 0;
    }
    const crownRatio = (crown: string): number => {
        const widths = crownWidths[crown];
        return widths?.before && widths.after ? widths.before / widths.after : 1;
    };

    const partnerIn = (parts: readonly MovingPart[], part: MovingPart): MovingPart | undefined =>
        (part.name ? parts.find((candidate) => candidate.name === part.name) : undefined);
    const crownLimbOf = (part: MovingPart): string => (isCrown(part.parent) ? after.crowns[part.parent]?.[0] ?? '' : part.parent);

    // New clumps swell up once the limb has reached them; in a crown that stays, from the bottom to the top.
    const clumpWindow = (clump: MovingPart): Span => {
        if (clump.partner) return [0.05, 0.8];
        const limb = limbs.byName[crownLimbOf(clump)];
        if (limb?.fate === 'grows') {
            let closest = 1e9;
            let place = 0;
            for (let index = 0; index < limb.count; index += 1) {
                const distance = Math.hypot(at(limb.x, index) - clump.x, at(limb.y, index) - clump.y);
                if (distance < closest) {
                    closest = distance;
                    place = index / (limb.count - 1);
                }
            }
            const start = limb.window[0] + (limb.window[1] - limb.window[0]) * (0.18 + 0.82 * place) + 0.02;
            return [start, Math.min(0.98, start + 0.24)];
        }
        const [first, last] = plan.clumps ?? [0.16, 0.55];
        const angle = Math.atan2(clump.fromAnchorY, clump.fromAnchorX);
        const fromTop = clamp((Math.PI - Math.abs(angle + Math.PI / 2)) / Math.PI);
        const start = first + (last - first) * (0.75 * (1 - fromTop) + 0.25 * ((clump.x * 7.3 + clump.y * 3.1) % 1));
        return [start, Math.min(0.97, start + 0.34)];
    };
    for (const clump of next.clumps) {
        clump.partner = partnerIn(old.clumps, clump);
        clump.window = clumpWindow(clump);
        if (!plan.sideClumps) continue;
        if (clump.parent === 'twig') clump.window = [0.8, 0.98];
        else if (!isCrown(clump.parent)) clump.fromBehind = true;
    }
    for (const clump of old.clumps) {
        clump.partner = partnerIn(next.clumps, clump);
        if (clump.partner) continue;
        const ratio = crownRatio(clump.parent) || 1;
        let closest = 1e9;
        for (const candidate of next.clumps) {
            if (candidate.parent !== clump.parent) continue;
            const distance = Math.hypot(candidate.fromAnchorX * ratio - clump.fromAnchorX, candidate.fromAnchorY * ratio - clump.fromAnchorY) - candidate.radius * 0.8;
            if (distance < closest) {
                closest = distance;
                clump.joins = candidate;
            }
        }
    }
    for (const thing of next.things) {
        thing.partner = partnerIn(old.things, thing);
        const limb = limbs.byName[thing.parent];
        const grows = limb?.fate === 'grows';
        if (thing.partner) thing.window = grows ? [0.05, 0.5] : [0.05, 0.85];
        else thing.window = limb && grows ? [limb.window[1] - 0.05, Math.min(1, limb.window[1] + 0.14)] : [0.62, 0.84];
    }
    for (const thing of old.things) thing.partner = partnerIn(next.things, thing);
    return { before: old, after: next, anchorOf, crownRatio };
};
