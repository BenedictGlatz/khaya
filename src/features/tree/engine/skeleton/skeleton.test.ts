import type { TreeSeed } from '@core/tree';
import { TREE_SEEDS } from '@core/tree';
import { data as curl } from '../../data/curlTree.generated';
import { data as lantern } from '../../data/lanternTree.generated';
import { data as moon } from '../../data/moonTree.generated';
import type { SkeletonData, TreeData } from '../../data/treeData.types';
import { LIGHT_TONES } from '../palette';
import type { StageView } from '../stageView';
import { drawOrder } from './drawOrder';
import { hangLanterns, pairShapes, shapeOutline } from './handShapes';
import { createLimbMover, limbOutline } from './limbMotion';
import type { LimbSet } from './limbs';
import { OLD_MARK, pairLimbs } from './limbs';
import { MORPH_PLANS } from './morphPlans';
import { prepareParts } from './parts';
import { createPlacement } from './placement';
import { skeletonOnScreen } from './screenSkeleton';

const TREES: Record<TreeSeed, TreeData> = { moon, curl, lantern };
const changes = TREE_SEEDS.flatMap((seed) => Object.keys(MORPH_PLANS[seed]).map((stage) => [seed, Number(stage)] as const));

const skeleton = (seed: TreeSeed, stage: number): SkeletonData => {
    const data = TREES[seed].skeletons[stage];
    if (!data) throw new Error(`no skeleton ${stage}`);
    return data;
};
// A stage drawn one to one: the sums need no more of a view than where its points lie.
const viewOf = (seed: TreeSeed, stage: number): StageView =>
    ({ foot: TREES[seed].stages[stage]?.foot, toX: (x: number) => x, toY: (y: number) => y, scale: 1 }) as unknown as StageView;

const setUp = (seed: TreeSeed, stage: number) => {
    const plan = MORPH_PLANS[seed][stage] ?? {};
    const before = skeletonOnScreen(viewOf(seed, stage - 1), 1, skeleton(seed, stage - 1));
    const after = skeletonOnScreen(viewOf(seed, stage), 1, skeleton(seed, stage));
    const limbs = pairLimbs(before, after, plan);
    const { moveAll } = createLimbMover(limbs, plan.sitsOn !== undefined);
    const parts = prepareParts(before, after, limbs, moveAll, plan);
    const shapes = pairShapes(plan, before, after);
    const hooks = hangLanterns(plan, shapes, parts, before, after);
    const items = drawOrder({ seed, plan, limbs, parts, shapes, hooks });
    return { plan, before, after, limbs, moveAll, parts, shapes, items, placeOf: createPlacement(plan, parts, hooks) };
};
const footOf = (limbs: LimbSet, name: string): [number, number] => {
    const limb = limbs.byName[name];
    return [limb?.x[0] ?? NaN, limb?.y[0] ?? NaN];
};

describe.each(changes)('the %s tree changing to stage %i', (seed, stage) => {
    const { plan, before, after, limbs, moveAll, parts, shapes, items, placeOf } = setUp(seed, stage);

    it('begins with every limb where the old stage has it', () => {
        moveAll(0);
        for (const [name, line] of Object.entries(before.limbs)) {
            const [x, y] = footOf(limbs, limbs.successors[name] ?? `${name}${OLD_MARK}`);
            expect(Math.hypot(x - (line.x[0] ?? NaN), y - (line.y[0] ?? NaN))).toBeLessThan(0.5);
        }
    });

    it('ends with every limb where the new stage has it, and without the old ones', () => {
        moveAll(1);
        for (const [name, line] of Object.entries(after.limbs)) {
            const [x, y] = footOf(limbs, name);
            expect(Math.hypot(x - (line.x[0] ?? NaN), y - (line.y[0] ?? NaN))).toBeLessThan(0.5);
        }
        for (const limb of limbs.ordered) if (limb.fate === 'leaves') expect(Math.max(...limb.left)).toBeLessThan(0.5);
    });

    it('ends with every new part in its place and size', () => {
        moveAll(1);
        for (const [kind, list] of [['clump', parts.after.clumps], ['thing', parts.after.things], ['wedge', parts.after.wedges]] as const) {
            for (const part of list) {
                const [x, y, size] = placeOf(part, kind, 1);
                expect(Math.hypot(x - part.x, y - part.y)).toBeLessThan(0.5);
                expect(size).toBeCloseTo(1, 1);
            }
        }
    });

    it('draws no broken numbers and knows every tone', () => {
        for (const p of [0, 0.31, 0.77, 1]) {
            moveAll(p);
            for (const limb of limbs.ordered) expect(limbOutline(limb)).not.toMatch(/NaN|undefined|Infinity/);
            for (const shape of shapes) if (shape) expect(shapeOutline(shape, p)).not.toMatch(/NaN|undefined|Infinity/);
        }
        for (const item of items) {
            const tone = item.kind === 'limb' ? item.limb.tone : item.kind === 'part' ? item.part.tone : item.kind === 'shape' ? item.shape.tone : null;
            if (tone) expect(LIGHT_TONES[seed][tone]).toBeDefined();
        }
    });

    it('is directed with names that exist', () => {
        const named = [...Object.keys(plan.limbs ?? {}), ...Object.keys(plan.same ?? {}), ...Object.keys(plan.twinOf ?? {}), ...(plan.rolls ?? [])];
        expect(named.filter((name) => !limbs.byName[name])).toEqual([]);
        expect(Object.values(plan.same ?? {}).filter((name) => !before.limbs[name])).toEqual([]);
    });
});
