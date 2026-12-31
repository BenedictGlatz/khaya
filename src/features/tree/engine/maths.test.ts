import { betweenMarks, clamp, mix, overshoot, part, sampleAt, smooth, spring, unpackPoints } from './maths';

describe('maths', () => {
    it('keeps numbers within limits and tells how much of a time has passed', () => {
        expect([clamp(-1), clamp(0.4), clamp(7, 2, 5)]).toEqual([0, 0.4, 5]);
        expect([part(1, 2, 4), part(3, 2, 4), part(9, 2, 4)]).toEqual([0, 0.5, 1]);
    });

    it.each([['smooth', smooth], ['spring', spring], ['overshoot', overshoot]])('%s begins at 0 and ends at 1', (_name, ease) => {
        expect(ease(0)).toBeCloseTo(0);
        expect(ease(1)).toBeCloseTo(1);
    });

    it('lets a spring and an overshoot go beyond the end on their way', () => {
        const highest = (ease: (share: number) => number): number => Math.max(...Array.from({ length: 101 }, (_, step) => ease(step / 100)));
        expect(highest(spring)).toBeGreaterThan(1.05);
        expect(highest(overshoot)).toBeGreaterThan(1.05);
    });

    it('reads between the values of a list', () => {
        expect(mix(10, 20, 0.3)).toBeCloseTo(13);
        expect([sampleAt([0, 10, 40], 0), sampleAt([0, 10, 40], 0.75), sampleAt([0, 10, 40], 2)]).toEqual([0, 25, 40]);
    });

    it('takes a place from one line to the matching one of another', () => {
        expect(betweenMarks([0, 0.5, 1], [0, 0.2, 1], 0.5)).toBeCloseTo(0.2);
        expect(betweenMarks([0, 0.5, 1], [0, 0.2, 1], 0.75)).toBeCloseTo(0.6);
    });

    it('unpacks eighths of a point, also negative ones', () => {
        const packed = btoa(String.fromCharCode(12, 0, 0xf8, 0xff));
        expect([...unpackPoints(packed)]).toEqual([1.5, -1]);
    });
});
