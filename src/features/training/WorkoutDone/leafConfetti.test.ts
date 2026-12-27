import { CONFETTI, confettiFrame } from './leafConfetti';
import { STILL_MS } from './doneMotion';

const [first] = CONFETTI;

describe('leafConfetti', () => {
    it('flies to every side, mostly as leaves', () => {
        expect(CONFETTI.filter(({ isDot }) => !isDot).length).toBeGreaterThan(20);
        expect(Math.min(...CONFETTI.map(({ out }) => out.x))).toBeLessThan(-100);
        expect(Math.max(...CONFETTI.map(({ out }) => out.x))).toBeGreaterThan(100);
    });

    it('bursts out, sails down and is gone', () => {
        if (!first) throw new Error('no confetti');
        expect(confettiFrame(first, 0)).toBeNull();
        const out = confettiFrame(first, first.start + 620);
        expect(out).toMatchObject({ scale: first.scale, opacity: 1 });
        expect(out?.x).toBeCloseTo(first.out.x);
        expect(confettiFrame(first, 2400)?.y).toBeGreaterThan(out?.y ?? Infinity);
        expect(confettiFrame(first, 3000)).toBeNull();
    });

    it('is in the air in the still picture', () => {
        expect(CONFETTI.every(piece => confettiFrame(piece, STILL_MS) !== null)).toBe(true);
    });
});
