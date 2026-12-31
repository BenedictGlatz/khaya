// What is drawn, from back to front. The order was found by looking: crowns behind the wood of the
// curl, the moon tree's arcs of leaves behind its trunk, everything small in front.
import type { TreeSeed } from '@core/tree';
import type { Hooks, MovingShape } from './handShapes';
import type { Limb, LimbSet } from './limbs';
import { OLD_MARK, isWood } from './limbs';
import type { MorphPlan } from './morphPlans';
import type { MovingPart, PartSet } from './parts';
import type { PartKind } from './placement';

/** One thing to draw. */
export type DrawItem =
    | { kind: 'limb'; limb: Limb }
    /** The sky inside a curl, from a share of its limb on. */
    | { kind: 'hole'; limb: Limb; from: number }
    | { kind: 'shape'; shape: MovingShape }
    /** The shaded edge of a band. */
    | { kind: 'shade'; shape: MovingShape }
    /** The thread a lantern hangs on. */
    | { kind: 'thread'; lantern: MovingPart }
    | { kind: 'part'; part: MovingPart; partKind: PartKind };

const CURLS = ['right', 'left'];
const CROWN_OF_CURL: Record<string, string> = { right: 'rightCrown', left: 'leftCrown' };
const CURL_HOLE_FROM = 0.42;
const ARC_TONES = ['crown', 'crownMid', 'crownLight'];

const withoutMark = (name: string): string => name.replace(OLD_MARK, '');

/** What the order is worked out from. */
export interface DrawOrderParts {
    seed: TreeSeed;
    plan: MorphPlan;
    limbs: LimbSet;
    parts: PartSet;
    /** The shapes paired by hand; null stands for the sun. */
    shapes: readonly (MovingShape | null)[];
    hooks: Hooks;
}

/**
 * Puts everything that moves into the order it is drawn in.
 * @param all - The limbs, parts and shapes of a change
 * @returns From back to front
 */
export const drawOrder = (all: DrawOrderParts): DrawItem[] => {
    const { seed, plan, limbs, shapes, hooks } = all;
    const { before, after } = all.parts;
    const items: DrawItem[] = [];
    const add = (partKind: PartKind, parts: readonly MovingPart[], isWanted: (part: MovingPart) => boolean): void => {
        for (const part of parts) if (isWanted(part)) items.push({ kind: 'part', part, partKind });
    };
    const addLimb = (limb: Limb): void => { items.push({ kind: 'limb', limb }); };

    // The curls to both sides, each with its crown.
    for (const curl of CURLS) {
        const limb = limbs.byName[curl];
        const crown = CROWN_OF_CURL[curl];
        if (plan.hole && limb) items.push({ kind: 'hole', limb, from: CURL_HOLE_FROM });
        for (const name of [curl, `${curl}${OLD_MARK}`]) {
            const own = limbs.byName[name];
            if (own) addLimb(own);
        }
        add('thing', before.things, (thing) => !thing.partner && thing.parent === crown);
        add('clump', before.clumps, (clump) => clump.parent === crown);
        add('clump', after.clumps, (clump) => clump.parent === crown);
        add('thing', after.things, (thing) => thing.parent === crown || thing.parent === curl);
    }
    const trunk = limbs.byName.trunk;
    if (plan.hole && trunk) items.push({ kind: 'hole', limb: trunk, from: plan.hole });

    // Limbs that are no wood: leaves, husks, arcs of leaves. Some are behind the wood, the others in front.
    const isCurl = (limb: Limb): boolean => CURLS.includes(withoutMark(limb.name));
    const green = Object.values(limbs.byName)
        .filter((limb) => limb.isLeaf || (!isWood(limb.tone) && !isCurl(limb)))
        .sort((a, b) => ARC_TONES.indexOf(a.tone) - ARC_TONES.indexOf(b.tone));
    const isBehindWood = (limb: Limb): boolean => (limb.tone === 'shade' && seed !== 'lantern') || (seed === 'moon' && ARC_TONES.includes(limb.tone));
    green.filter(isBehindWood).forEach(addLimb);
    const isArcWedge = (wedge: MovingPart): boolean => seed === 'moon' && ARC_TONES.includes(wedge.tone);
    add('wedge', before.wedges, isArcWedge);
    add('wedge', after.wedges, isArcWedge);
    const isDark = (part: MovingPart): boolean => part.tone === 'crownDark';
    if (seed !== 'curl') {
        add('clump', before.clumps, isDark);
        add('clump', after.clumps, (clump) => isDark(clump) && clump.patchCount < 2);
    }

    if (plan.shapes) {
        // Shapes paired by hand take the place of the wood and its wedges.
        for (const shape of shapes) {
            if (!shape) {
                const sun = after.things.find((thing) => thing.name === 'sun');
                if (sun) {
                    sun.isAmongShapes = true;
                    items.push({ kind: 'part', part: sun, partKind: 'thing' });
                }
                continue;
            }
            items.push({ kind: 'shape', shape });
            if (shape.isBand && !['edge', 'web1', 'web2'].includes(shape.name)) items.push({ kind: 'shade', shape });
        }
        for (const lantern of after.things) if (hooks.has(lantern)) items.push({ kind: 'thread', lantern });
    } else {
        for (const limb of limbs.ordered) if (isWood(limb.tone) && !isCurl(limb)) addLimb(limb);
        add('wedge', before.wedges, (wedge) => !isArcWedge(wedge));
        add('wedge', after.wedges, (wedge) => !isArcWedge(wedge));
    }

    const hasNewArc = Object.values(limbs.byName).some((limb) => limb.swells && limb.fate === 'grows');
    if (hasNewArc) add('clump', before.clumps, () => true);
    const isGlow = (thing: MovingPart): boolean => thing.name === 'glow';
    add('thing', before.things, isGlow);
    add('thing', after.things, isGlow);
    for (const limb of green) if (!isBehindWood(limb) && !(plan.shapes && limb.name.startsWith('thread'))) addLimb(limb);

    // Everything not drawn yet lies in front.
    const isInFront = (part: MovingPart): boolean => !isGlow(part)
        && !(seed !== 'curl' && isDark(part) && part.patchCount <= 1)
        && !CURLS.some((curl) => part.parent === CROWN_OF_CURL[curl] || part.parent === curl);
    add('clump', after.clumps, (clump) => clump.fromBehind);
    if (!hasNewArc) add('clump', before.clumps, isInFront);
    add('thing', before.things, (thing) => isInFront(thing) && !thing.partner);
    add('clump', after.clumps, (clump) => isInFront(clump) && !clump.fromBehind);
    for (const thing of after.things) {
        if (!isInFront(thing) || thing.isAmongShapes) continue;
        const isSunOfShapes = plan.shapes !== undefined && thing.name === 'sun';
        if (thing.partner && !hooks.has(thing) && !isSunOfShapes && isInFront(thing.partner)) items.push({ kind: 'part', part: thing.partner, partKind: 'thing' });
        items.push({ kind: 'part', part: thing, partKind: 'thing' });
    }
    return items;
};
