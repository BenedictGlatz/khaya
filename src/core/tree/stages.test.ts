import { LAST_STAGE, TREE_STAGES, cmFromPoints, formatMetres, metresFromCm, progressInStage, stageAt, stageName } from './stages';

describe('the stages', () => {
    it('begin at the agreed heights in metres', () => {
        expect(TREE_STAGES.map(({ fromCm }) => metresFromCm(fromCm))).toEqual([0, 0.75, 5, 21, 47, 274, 1370, 5479, 13697]);
    });

    it.each(TREE_STAGES.map(({ name, fromCm }, index) => [name, fromCm, index + 1] as const))('%s begins exactly at %i cm', (name, fromCm, stage) => {
        expect(stageAt(fromCm)).toBe(stage);
        expect(stageName(stage)).toBe(name);
        if (stage > 1) expect(stageAt(fromCm - 1)).toBe(stage - 1);
    });

    it('end with 50 years, however high the tree gets', () => {
        expect(stageAt(99_999_999)).toBe(LAST_STAGE);
        expect(progressInStage(99_999_999)).toBe(1);
    });
});

describe('progressInStage', () => {
    it('runs from 0 to the next stage', () => {
        expect(progressInStage(0)).toBe(0);
        expect(progressInStage(75)).toBe(0);
        expect(progressInStage(1_300)).toBeCloseTo(0.5);
        expect(progressInStage(2_099)).toBeLessThan(1);
    });
});

describe('growing', () => {
    it('makes 100 points one metre', () => {
        expect(cmFromPoints(100)).toBe(100);
        expect(cmFromPoints(50) + cmFromPoints(20)).toBe(70);
    });

    it('never shrinks the tree and never leaves a part of a centimetre', () => {
        expect(cmFromPoints(-20)).toBe(0);
        expect(cmFromPoints(33.4)).toBe(33);
    });

    it('adds up without drifting, over years of small amounts', () => {
        let height = 0;
        for (let count = 0; count < 100_000; count += 1) height += cmFromPoints(7);
        expect(height).toBe(700_000);
    });
});

describe('formatMetres', () => {
    it('uses the signs of the language', () => {
        expect(formatMetres(1_369_750, 'de')).toBe('13.697,50');
        expect(formatMetres(1_369_750, 'en')).toBe('13,697.50');
        expect(formatMetres(7, 'de-DE')).toBe('0,07');
    });
});
