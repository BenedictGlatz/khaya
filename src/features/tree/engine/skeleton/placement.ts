// Where a clump, a thing or a wedge is at a moment of the change, and how large.
import { clamp, mix, overshoot, part, smooth } from '../maths';
import type { Span } from '../transformation';
import type { Hooks } from './handShapes';
import type { MorphPlan } from './morphPlans';
import type { MovingPart, PartSet } from './parts';
import { isCrown } from './parts';

/** Middle and size of a part. */
export type Place = readonly [x: number, y: number, size: number];
/** Which of the three kinds a part is. */
export type PartKind = 'clump' | 'thing' | 'wedge';

const eased = (p: number, [from, to]: Span): number => smooth(part(p, from, to));
const CROWN_MOVES: Span = [0.05, 0.75];
const WHOLE_CROWN_MOVES: Span = [0.04, 0.78];

type Box = readonly [left: number, top: number, right: number, bottom: number];

const boxAround = (clumps: readonly MovingPart[]): Box => {
    let [left, top, right, bottom] = [1e9, 1e9, -1e9, -1e9];
    for (const { x, y, radius } of clumps) {
        left = Math.min(left, x - radius * 0.8);
        right = Math.max(right, x + radius * 0.8);
        top = Math.min(top, y - radius * 0.8);
        bottom = Math.max(bottom, y + radius * 0.8);
    }
    return [left, top, right, bottom];
};

// The place a clump would have if its crown were as large as the other one.
const placeInOther = ({ x, y }: MovingPart, own: Box, other: Box): readonly [number, number] => [
    other[0] + ((x - own[0]) / (own[2] - own[0])) * (other[2] - other[0]),
    other[1] + ((y - own[1]) / (own[3] - own[1])) * (other[3] - other[1]),
];

/**
 * Prepares the places of all parts.
 * @param plan - The direction of the change
 * @param parts - The parts
 * @param hooks - Where lanterns hang
 * @returns A function telling a part's place at a moment
 */
export const createPlacement = (plan: MorphPlan, parts: PartSet, hooks: Hooks): ((item: MovingPart, kind: PartKind, p: number) => Place) => {
    const { anchorOf, crownRatio } = parts;
    const inCrown = (clumps: readonly MovingPart[]): MovingPart[] => clumps.filter((clump) => isCrown(clump.parent));
    const oldCrown = boxAround(inCrown(parts.before.clumps));
    const newCrown = boxAround(inCrown(parts.after.clumps));
    // How the crown's size changes, seen from the new one.
    const growth = Math.sqrt(((oldCrown[2] - oldCrown[0]) * (oldCrown[3] - oldCrown[1])) / (newCrown[2] - newCrown[0]) / (newCrown[3] - newCrown[1]));
    // How far a crown around a curl has spread out, seen from the new one.
    const spreadOf = (crown: string, p: number): number => {
        const ratio = crownRatio(crown);
        return ratio === 1 ? 1 : mix(ratio, 1, eased(p, CROWN_MOVES));
    };

    // Leaves at the sides slide out from behind the crown; they never appear in mid-air.
    const fromBehindCrown = (item: MovingPart, p: number): Place => {
        const share = eased(p, [0.16, 0.82]);
        const [x, y] = placeInOther(item, newCrown, oldCrown);
        return [mix(x, item.x, share), mix(y - item.radius * 1.5, item.y, share), p < 0.1 ? 0 : mix(0.5, 1, share)];
    };
    const inWholeCrown = (item: MovingPart, kind: PartKind, p: number): Place => {
        const share = eased(p, WHOLE_CROWN_MOVES);
        if (item.isNew && kind === 'clump') {
            const [x, y] = placeInOther(item, newCrown, oldCrown);
            const swells = part(p, item.window[0], item.window[1]);
            return [mix(x, item.x, share), mix(y, item.y, share), swells <= 0 ? 0 : overshoot(swells) * mix(Math.min(1, growth * 1.15), 1, share)];
        }
        const [x, y] = placeInOther(item, oldCrown, newCrown);
        const fades = mix(1, 0.55, eased(p, [0.36, 0.66])) * (1 - eased(p, [0.56, 0.74]));
        return [mix(item.x, x, share), mix(item.y, y, share), mix(1, 1 / growth, share) * fades];
    };
    // The new one of a pair, on its way from the old one's place.
    const becomesNew = (item: MovingPart, old: MovingPart, kind: PartKind, p: number): Place => {
        const [x, y] = anchorOf(item, true);
        const spread = isCrown(item.parent) ? spreadOf(item.parent, p) : 1;
        const share = eased(p, item.window);
        const size = mix(old.radius, item.radius, share);
        return [
            x + mix(old.x - item.firstAnchor[0], item.fromAnchorX * spread, share),
            y + mix(old.y - item.firstAnchor[1], item.fromAnchorY * spread, share),
            (size / item.radius) * mix(kind === 'clump' ? 0.74 : 0.6, 1, smooth(part(share, 0, 0.8))),
        ];
    };
    // The old one of a pair goes the same way and hides behind the new one.
    const goesWithNew = (item: MovingPart, next: MovingPart, kind: PartKind, p: number): Place => {
        const [x, y] = anchorOf(next, true);
        const spread = isCrown(next.parent) ? spreadOf(next.parent, p) : 1;
        const share = eased(p, next.window);
        return [
            x + mix(item.x - next.firstAnchor[0], next.fromAnchorX * spread, share),
            y + mix(item.y - next.firstAnchor[1], next.fromAnchorY * spread, share),
            (mix(item.radius, next.radius, share) / item.radius) * mix(1, kind === 'clump' ? 0.8 : 0.85, smooth(part(share, 0.45, 1))),
        ];
    };
    const appears = (item: MovingPart, p: number): Place => {
        const [x, y] = anchorOf(item, true);
        const share = part(p, item.window[0], item.window[1]);
        const spread = isCrown(item.parent) ? spreadOf(item.parent, p) * mix(0.86, 1, smooth(share)) : 1;
        return [x + item.fromAnchorX * spread, y + item.fromAnchorY * spread, Math.max(0, share <= 0 ? 0 : overshoot(share))];
    };
    const leaves = (item: MovingPart, kind: PartKind, p: number): Place => {
        const [anchorX, anchorY] = anchorOf(item, false);
        const inOwnCrown = isCrown(item.parent);
        const ratio = inOwnCrown ? crownRatio(item.parent) : 1;
        const spread = ratio === 1 ? 1 : mix(1, 1 / ratio, eased(p, CROWN_MOVES));
        const x = anchorX + item.fromAnchorX * spread;
        const y = anchorY + item.fromAnchorY * spread;
        if (kind === 'thing') return [x, y, 1 - eased(p, plan.oldThings ?? [0.55, 0.85])];
        if (plan.crownStays && inOwnCrown) return [x, y, p > 0.74 ? 0 : spread * mix(1, 0.93, eased(p, [0.3, 0.74]))];
        const target = item.joins;
        if (!target) return [x, y, 1 - eased(p, plan.oldClumps ?? [0.2, 0.7])];
        const [targetX, targetY] = anchorOf(target, true);
        const targetSpread = spreadOf(target.parent, p);
        const share = eased(p, [0.22, 0.86]);
        return [
            mix(x, targetX + target.fromAnchorX * targetSpread, share),
            mix(y, targetY + target.fromAnchorY * targetSpread, share),
            mix(1, Math.min(1, (0.72 * target.radius) / item.radius), share),
        ];
    };

    return (item, kind, p) => {
        const { partner } = item;
        if (item.fromBehind) return fromBehindCrown(item, p);
        if (hooks.has(item)) {
            const { x, y, size } = hooks.hangingAt(item, p);
            return [x, y, size];
        }
        if (plan.wholeCrown && isCrown(item.parent)) return inWholeCrown(item, kind, p);
        if (partner && item.isNew && item.name === 'sun' && plan.shapes) {
            const [from, to] = plan.shapes.wall ?? [0.03, 0.83];
            const share = eased(p, [from, to]);
            return [mix(partner.x, item.x, share), mix(partner.y, item.y, share), mix(partner.radius, item.radius, share) / item.radius];
        }
        if (kind === 'wedge') {
            const [x, y] = anchorOf(item, item.isNew);
            const share = item.isNew ? eased(p, [0.15, 0.7]) : 1 - eased(p, plan.oldWedges ?? [0.35, 0.85]);
            return [x + item.fromAnchorX, y + item.fromAnchorY, clamp(share)];
        }
        if (partner) return item.isNew ? becomesNew(item, partner, kind, p) : goesWithNew(item, partner, kind, p);
        return item.isNew ? appears(item, p) : leaves(item, kind, p);
    };
};
