import { chameleonTones } from '@shared/Chameleon';
import { rigLean, rigMouth, rigShapes } from './chameleonRig';
import type { RigPose } from './chameleonRig';

const TONES = chameleonTones('#B5E550');
const pose = (changes: Partial<RigPose> = {}): RigPose => ({
    turn: 0, stepPhase: 0.2, stepAmount: 0, bob: 0, sway: 0, tongue: 0, look: 0, eyesOpen: 1, strain: 0, sweatPhase: 0, ...changes,
});
const withFill = (fill: string, changes: Partial<RigPose>) => rigShapes(pose(changes), TONES).filter((shape) => shape.fill === fill);

describe('chameleonRig', () => {
    it('has its mouth on the side it looks to', () => {
        expect(rigMouth(pose()).x).toBeGreaterThan(0);
        expect(rigMouth(pose({ turn: 1 })).x).toBeLessThan(0);
    });

    it('shows one eye from the side and both in the middle of the turn', () => {
        expect(withFill(TONES.eye, {})).toHaveLength(1);
        expect(withFill(TONES.eye, { turn: 0.42 })).toHaveLength(2);
        expect(withFill(TONES.eye, { turn: 1 })).toHaveLength(1);
    });

    it('has no mouth without the tongue, and closes its eyes as lines', () => {
        expect(withFill(TONES.deep, {})).toHaveLength(0);
        expect(withFill(TONES.deep, { tongue: 1 })).toHaveLength(1);
        expect(withFill(TONES.ink, { eyesOpen: 0 })).toHaveLength(0);
    });

    it('draws only finished numbers at every moment of a turn', () => {
        for (let turn = 0; turn <= 1; turn += 0.05) {
            const shapes = rigShapes(pose({ turn, stepAmount: 1, tongue: 0.5, sway: 12, strain: 1, sweatPhase: turn }), TONES);
            expect(shapes.length).toBeLessThanOrEqual(17);
            for (const shape of shapes) expect(shape.d).not.toMatch(/NaN|undefined|Infinity/);
        }
    });

    it('leans forward and sweats only while it is pulled along', () => {
        expect(rigLean(0)).toMatch(/^matrix\(1 0 -?0\.000 1\.000 0 0\)$/);
        expect(rigMouth(pose({ strain: 1 })).x).toBeGreaterThan(rigMouth(pose()).x);
        const calm = rigShapes(pose(), TONES).length;
        expect(rigShapes(pose({ strain: 1 }), TONES)).toHaveLength(calm + 2);
    });
});
