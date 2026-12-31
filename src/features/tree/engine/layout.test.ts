import type { TreeSeed } from '@core/tree';
import { TREE_SEEDS, TREE_STAGES } from '@core/tree';
import { data as curl } from '../data/curlTree.generated';
import { data as lantern } from '../data/lanternTree.generated';
import { data as moon } from '../data/moonTree.generated';
import type { StageData, TreeData } from '../data/treeData.types';
import type { SceneFrame } from './layout';
import { liftOfStage, placeStage, sizeAtHeight, stageSizes } from './layout';

const TREES: Record<TreeSeed, TreeData> = { moon, curl, lantern };
const FRAMES: SceneFrame[] = [
    { width: 390, height: 844, headerTop: 14 }, { width: 360, height: 500, headerTop: 10 }, { width: 430, height: 800, headerTop: 61 },
];
const cases = TREE_SEEDS.flatMap((seed) => FRAMES.map((frame) => [seed, `${frame.width}x${frame.height}`, frame] as const));

const stageOf = (seed: TreeSeed, stage: number): StageData => {
    const data = TREES[seed].stages[stage];
    if (!data) throw new Error(`no stage ${stage}`);
    return data;
};

describe.each(cases)('the %s tree on %s', (seed, _size, frame) => {
    const sizes = stageSizes(TREES[seed].stages, frame);
    const heightOnScreen = (heightCm: number, stage: number): number => {
        const data = stageOf(seed, stage);
        return (data.foot[1] - data.extent[0]) * placeStage(data, frame).scale * sizeAtHeight(heightCm, sizes);
    };

    it('grows within every stage', () => {
        TREE_STAGES.slice(0, -1).forEach(({ fromCm }, index) => {
            const end = (TREE_STAGES[index + 1]?.fromCm ?? 0) - 1;
            expect(heightOnScreen(end, index + 1)).toBeGreaterThan(heightOnScreen(fromCm, index + 1));
        });
    });

    it('never begins a stage lower than the one before ended', () => {
        // The seed lies in the ground: there only the whole picture counts, not the height above the ground.
        TREE_STAGES.slice(2).forEach(({ fromCm }, index) => {
            const stage = index + 3;
            // The sizes go in steps of two thousandths.
            expect(heightOnScreen(fromCm, stage)).toBeGreaterThan(heightOnScreen(fromCm - 1, stage - 1) - 1);
        });
    });

    it('shows a young tree whole and between the texts', () => {
        const data = stageOf(seed, 4);
        const { scale, y } = placeStage(data, frame);
        const size = sizes[4]?.[1] ?? 1;
        const top = y - liftOfStage(data, 4, scale, sizes) + (data.foot[1] - (data.foot[1] - data.extent[0]) * size) * scale;
        expect(top).toBeGreaterThan(frame.headerTop + 40);
        expect(top + (data.extent[1] - data.extent[0]) * size * scale).toBeLessThan(frame.height);
    });
});

it('ends full size at 50 years', () => {
    expect(sizeAtHeight(1_400_000, stageSizes(moon.stages, { width: 390, height: 844, headerTop: 14 }))).toBe(1);
});
