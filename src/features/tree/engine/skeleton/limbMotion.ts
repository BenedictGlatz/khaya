// Where every limb is at a moment of the change. The moment p runs from 0 (old stage) to 1 (new one).
import { at, betweenMarks, clamp, mix, overshoot, part, sampleAt, smooth } from '../maths';
import type { Limb, LimbPose, LimbSet } from './limbs';
import { OLD_MARK } from './limbs';

/** A point on the screen. */
export type ScreenPoint = readonly [x: number, y: number];

/**
 * A point on a limb as it is now.
 * @param limb - The limb
 * @param place - Where on it, 0 to 1, as marked in one of the stages
 * @param isNewPlace - Whether the place was marked in the new stage
 * @returns The point
 */
export const pointOnLimb = (limb: Limb, place: number, isNewPlace: boolean): ScreenPoint => {
    let share = place;
    if (limb.knees) share = betweenMarks((isNewPlace ? limb.after : limb.before)?.knees ?? [], limb.knees, place);
    return [sampleAt(limb.x, share), sampleAt(limb.y, share)];
};

const isOnNewPlace = (limb: Limb): boolean => !limb.isAtOldPlace && limb.fate !== 'leaves';

const startOf = (limb: Limb, limbs: LimbSet['byName'], share: number): ScreenPoint => {
    const parent = limb.parent ? limbs[limb.parent] : undefined;
    if (parent) {
        const [x, y] = pointOnLimb(parent, limb.at, isOnNewPlace(limb));
        if (!limb.offset) return [x, y];
        const [beforeX, beforeY, afterX, afterY] = limb.offset;
        return [x + mix(beforeX, afterX, share), y + mix(beforeY, afterY, share)];
    }
    const before = limb.before ?? limb.after;
    const after = limb.after ?? limb.before;
    return before && after ? [mix(before.x, after.x, share), mix(before.y, after.y, share)] : [0, 0];
};

const setPoint = (limb: Limb, index: number, x: number, y: number): void => {
    limb.x[index] = x;
    limb.y[index] = y;
};

const setWidth = (limb: Limb, index: number, pose: LimbPose, share: number): void => {
    limb.left[index] = at(pose.left, index) * share;
    limb.right[index] = at(pose.right, index) * share;
};

// The limb as drawn, from where it begins now; its widths follow a share of their own at each point.
const drawAsPose = (limb: Limb, pose: LimbPose, start: ScreenPoint, widthAt: (index: number) => number): void => {
    let [x, y] = start;
    for (let index = 0; index < limb.count; index += 1) {
        setWidth(limb, index, pose, widthAt(index));
        if (index === limb.count - 1) break;
        x += Math.cos(at(pose.angles, index)) * at(pose.lengths, index);
        y += Math.sin(at(pose.angles, index)) * at(pose.lengths, index);
        setPoint(limb, index + 1, x, y);
    }
};

// A limb of both stages: a wave from its foot to its tip, first the foot turns, last the tip rolls in.
const turn = (limb: Limb, before: LimbPose, after: LimbPose, start: ScreenPoint, p: number): void => {
    const passed = part(p, limb.window[0], limb.window[1]);
    let [x, y] = start;
    for (let index = 0; index < limb.count; index += 1) {
        const share = limb.rolls ? smooth(part(passed, 0.03, 0.92)) : smooth(clamp(passed * 1.35 - (0.35 * index) / (limb.count - 1)));
        const turned = limb.rolls ? smooth(part(passed, 0.02, 0.8)) : share;
        limb.left[index] = mix(at(before.left, index), at(after.left, index), share);
        limb.right[index] = mix(at(before.right, index), at(after.right, index), share);
        if (index === limb.count - 1) break;
        const angle = mix(at(before.angles, index), at(after.angles, index), turned);
        const length = mix(at(before.lengths, index), at(after.lengths, index), share);
        x += Math.cos(angle) * length;
        y += Math.sin(angle) * length;
        setPoint(limb, index + 1, x, y);
    }
};

// A root arch rises out of the water as a closed arch: what is still below the line is not seen.
const riseFromWater = (limb: Limb, pose: LimbPose, start: ScreenPoint, share: number): void => {
    const xs = [pose.x];
    const ys = [pose.y];
    for (let index = 0; index < limb.count - 1; index += 1) {
        xs.push(at(xs, index) + Math.cos(at(pose.angles, index)) * at(pose.lengths, index));
        ys.push(at(ys, index) + Math.sin(at(pose.angles, index)) * at(pose.lengths, index));
    }
    const waterLine = Math.max(at(ys, 0), at(ys, limb.count - 1));
    const height = waterLine - Math.min(...ys);
    const missing = (1 - share) * height * 1.15;
    for (let index = 0; index < limb.count; index += 1) {
        const y = at(ys, index);
        const width = share >= 1 ? 1 : mix(Math.sqrt(clamp((waterLine - y - missing) / (height * 0.3))), 1, smooth(part(share, 0.85, 1)));
        setPoint(limb, index, start[0] + at(xs, index) - pose.x, Math.min(start[1] + y - pose.y + missing, start[1] + waterLine - pose.y));
        setWidth(limb, index, pose, width);
    }
};

// A leaf unfolds from its stalk.
const unfold = (limb: Limb, pose: LimbPose, start: ScreenPoint, p: number, isThere: number, sway: number): void => {
    const size = limb.fate === 'grows' ? overshoot(part(p, limb.window[0], limb.window[1])) : isThere;
    const fold = (1 - isThere) * 0.9 * (Math.cos(at(pose.angles, 0)) > 0 ? -1 : 1);
    let [x, y] = start;
    for (let index = 0; index < limb.count; index += 1) {
        limb.left[index] = at(pose.left, index) * Math.max(0, size) * mix(0.45, 1, isThere);
        limb.right[index] = at(pose.right, index) * Math.max(0, size) * mix(0.45, 1, isThere);
        if (index === limb.count - 1) break;
        const angle = at(pose.angles, index) + fold + sway * 2;
        x += Math.cos(angle) * at(pose.lengths, index) * size;
        y += Math.sin(angle) * at(pose.lengths, index) * size;
        setPoint(limb, index + 1, x, y);
    }
};

// Wood pushes its tip forward along its line; the young end is thin.
const pushForward = (limb: Limb, pose: LimbPose, start: ScreenPoint, isThere: number, sway: number): void => {
    const { count } = limb;
    const tip = (count - 1) * isThere;
    const filled = smooth(part(isThere, 0.72, 1));
    const thickness = mix(0.45, 1, isThere);
    let [x, y] = start;
    for (let index = 0; index < count; index += 1) {
        const taper = mix(clamp((tip - index) / (count * 0.34) + 0.12), 1, filled) * thickness;
        setWidth(limb, index, pose, index <= tip ? Math.sqrt(taper) : 0);
        if (index === count - 1) break;
        const length = at(pose.lengths, index) * clamp(tip - index);
        const angle = at(pose.angles, index) + (sway * index) / count;
        x += Math.cos(angle) * length;
        y += Math.sin(angle) * length;
        setPoint(limb, index + 1, x, y);
    }
    if (isThere <= 0.004) {
        limb.left.fill(0);
        limb.right.fill(0);
    }
};

const growOrLeave = (limb: Limb, start: ScreenPoint, p: number, share: number, keepsHusk: boolean): void => {
    const pose = limb.after ?? limb.before;
    if (!pose) return;
    const { count, name } = limb;
    const grows = limb.fate === 'grows';
    const isThere = grows ? share : 1 - share;
    // A limb that has just arrived swings a little.
    const since = p - limb.window[1];
    const sway = grows && since > 0 ? 0.035 * Math.exp(-7 * since) * Math.sin(22 * since) * (1 - smooth(part(p, 0.85, 1))) : 0;
    if (limb.swells) {
        drawAsPose(limb, pose, start, (index) => smooth(clamp(isThere * 1.7 - 0.7 * (grows ? index / count : 1 - index / count))));
    } else if (name.startsWith('rootArc') && grows) riseFromWater(limb, pose, start, share);
    else if (limb.isLeaf) unfold(limb, pose, start, p, isThere, sway);
    else if (keepsHusk && !grows && name.startsWith('husk')) {
        // Half of a husk fades from its tip to its foot, nothing comes loose.
        drawAsPose(limb, pose, start, (index) => smooth(clamp(isThere * 1.7 - 0.7 * (1 - index / (count - 1)))));
    } else if (!grows && /^(husk|calyx)/.test(name)) {
        // A husk fades from both ends to its middle.
        drawAsPose(limb, pose, start, (index) => smooth(clamp(isThere * 2 - Math.abs((2 * index) / (count - 1) - 1))));
    } else pushForward(limb, pose, start, isThere, sway);
};

/** Moves the limbs of a change. */
export interface LimbMover {
    /** Brings all limbs to a moment. */
    moveAll: (p: number) => void;
}

/**
 * Prepares the movement: works out how far each limb sits off its parent at both ends, so that
 * everything stands exactly as drawn there.
 * @param set - The limbs
 * @param keepsHusk - Whether the husk's halves stay on the twig while they go
 * @returns The mover
 */
export const createLimbMover = (set: LimbSet, keepsHusk: boolean): LimbMover => {
    const { byName, ordered } = set;
    const move = (limb: Limb, p: number): void => {
        const share = smooth(part(p, limb.window[0], limb.window[1]));
        const start = startOf(limb, byName, share);
        setPoint(limb, 0, start[0], start[1]);
        if (limb.fate === 'stays' && limb.before && limb.after) turn(limb, limb.before, limb.after, start, p);
        else growOrLeave(limb, start, p, share, keepsHusk);
    };
    const moveWithParents = (limb: Limb, p: number): void => {
        const parent = limb.parent ? byName[limb.parent] : undefined;
        if (parent) moveWithParents(parent, p);
        move(limb, p);
    };
    for (const limb of ordered) {
        const parent = limb.parent ? byName[limb.parent] : undefined;
        if (!parent) continue;
        moveWithParents(parent, 0);
        const atStart = pointOnLimb(parent, limb.at, isOnNewPlace(limb));
        moveWithParents(parent, 1);
        const atEnd = pointOnLimb(parent, limb.at, isOnNewPlace(limb));
        const before = limb.before ?? limb.after;
        const after = limb.after ?? limb.before;
        if (!before || !after) continue;
        const startOffset = [before.x - atStart[0], before.y - atStart[1]] as const;
        const endOffset = [after.x - atEnd[0], after.y - atEnd[1]] as const;
        // One that grows sits where it will end from the beginning on; one that leaves stays where it was.
        if (limb.fate === 'stays') limb.offset = [...startOffset, ...endOffset];
        else limb.offset = limb.fate === 'grows' ? [...endOffset, ...endOffset] : [...startOffset, ...startOffset];
    }
    return { moveAll: (p) => { for (const limb of ordered) move(limb, p); } };
};

/**
 * The outline of a limb: a band around its line with a round tip.
 * @param limb - The limb as it is now
 * @returns An SVG path; empty while it has no width
 */
export const limbOutline = (limb: Limb): string => {
    const { x, y, left, right, count } = limb;
    const leftSide: string[] = [];
    let rightSide = '';
    let tip = 0;
    for (let index = 0; index < count; index += 1) {
        const previous = index ? index - 1 : 0;
        const following = index < count - 1 ? index + 1 : index;
        const dx = at(x, following) - at(x, previous);
        const dy = at(y, following) - at(y, previous);
        const length = Math.hypot(dx, dy);
        // Too short to have a direction: it goes on in the last one, and at the very beginning upwards.
        if (length >= 1e-3) {
            limb.directionX = dx / length;
            limb.directionY = dy / length;
        } else limb.directionY = limb.directionY || -1;
        const { directionX, directionY } = limb;
        const widthLeft = at(left, index);
        const widthRight = at(right, index);
        if (widthLeft + widthRight < 0.15 && index) continue;
        leftSide.push(`${(at(x, index) - directionY * widthLeft).toFixed(1)} ${(at(y, index) + directionX * widthLeft).toFixed(1)}`);
        rightSide = `L${(at(x, index) + directionY * widthRight).toFixed(1)} ${(at(y, index) - directionX * widthRight).toFixed(1)}${rightSide}`;
        tip = (widthLeft + widthRight) / 2;
    }
    if (!leftSide.length) return '';
    const tipRadius = Math.max(0.1, tip).toFixed(1);
    const footRadius = Math.max(0.1, (at(left, 0) + at(right, 0)) * 0.42).toFixed(1);
    const roundFoot = limb.parent && !limb.isLeaf && leftSide.length > 1 ? `A${footRadius} ${footRadius} 0 0 0 ${leftSide[0]}` : '';
    return `M${leftSide.join('L')}A${tipRadius} ${tipRadius} 0 0 0 ${rightSide.slice(1)}${roundFoot}z`;
};

/**
 * The limb an old name stands for now.
 * @param set - The limbs
 * @param oldName - A limb of the old stage
 * @returns The limb it became, or itself while it leaves
 */
export const limbOfOld = (set: LimbSet, oldName: string): Limb | undefined =>
    set.byName[set.successors[oldName] ?? ''] ?? set.byName[`${oldName}${OLD_MARK}`];
