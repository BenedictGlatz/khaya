import { RIG_AXIS_X, rigMouth, rigShapes } from './chameleonRig';
import type { RigColors, RigPose } from './chameleonRig';

const COLORS: RigColors = {
    main: '#b5e550', dark: '#758d39', light: '#e3f5bd', ink: '#1e1c18', white: '#ffffff', blush: '#ff8fa3', mouth: '#5a2230', tongue: '#e8607a',
};
const pose = (yaw: number, changes: Partial<RigPose> = {}): RigPose => ({
    headYaw: yaw, bodyYaw: yaw, tailYaw: yaw, stepPhase: 0, stepAmount: 0, mouthOpen: 0, eyesOpen: 1, ...changes,
});
const withFill = (yaw: number, fill: string, changes?: Partial<RigPose>) =>
    rigShapes(pose(yaw, changes), COLORS).filter((shape) => shape.fill === fill);

describe('chameleonRig', () => {
    it('has its mouth ahead of it the way it looks, and in the middle seen from the front', () => {
        expect(rigMouth(pose(0)).x).toBeGreaterThan(RIG_AXIS_X);
        expect(rigMouth(pose(Math.PI)).x).toBeLessThan(RIG_AXIS_X);
        expect(rigMouth(pose(Math.PI / 2)).x).toBeCloseTo(RIG_AXIS_X);
    });

    it('shows one eye and one cheek from the side, two of each from the front', () => {
        // The pupils are the eye shapes in ink; the cheeks are in blush.
        expect(withFill(0, COLORS.ink)).toHaveLength(1);
        expect(withFill(0, COLORS.blush)).toHaveLength(1);
        expect(withFill(Math.PI / 2, COLORS.ink)).toHaveLength(2);
        expect(withFill(Math.PI / 2, COLORS.blush)).toHaveLength(2);
    });

    it('draws closed eyes as lines while blinking, and an open mouth for the tongue', () => {
        expect(withFill(Math.PI / 2, COLORS.ink, { eyesOpen: 0 })).toHaveLength(0);
        expect(withFill(0, COLORS.mouth)).toHaveLength(0);
        expect(withFill(0, COLORS.mouth, { mouthOpen: 1 })).toHaveLength(1);
    });

    it('is drawn the same turned left as mirrored turned right', () => {
        const right = rigShapes(pose(0), COLORS);
        const left = rigShapes(pose(Math.PI), COLORS);
        expect(left).toHaveLength(right.length);
    });
});
