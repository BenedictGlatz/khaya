import { CONFETTI, confettiFrame } from './leafConfetti';
import { SHOWN_MS, STILL_MS } from './doneMotion';

const [first] = CONFETTI;
const BOTTOM = 459;

describe('leafConfetti', () => {
    it('flies to every side, mostly as leaves', () => {
        expect(CONFETTI.filter(({ isDot }) => !isDot).length).toBeGreaterThan(20);
        expect(Math.min(...CONFETTI.map(({ out }) => out.x))).toBeLessThan(-100);
        expect(Math.max(...CONFETTI.map(({ out }) => out.x))).toBeGreaterThan(100);
    });

    it('bursts out and sails down', () => {
        if (!first) throw new Error('no confetti');
        expect(confettiFrame(first, 0, BOTTOM)).toBeNull();
        const out = confettiFrame(first, first.start + 620, BOTTOM);
        expect(out).toMatchObject({ scale: first.scale });
        expect(out?.x).toBeCloseTo(first.out.x);
        expect(confettiFrame(first, 2400, BOTTOM)?.y).toBeGreaterThan(out?.y ?? Infinity);
    });

    it('has sailed out of the picture, every leaf, before the circle shrinks', () => {
        CONFETTI.forEach(piece => {
            expect(piece.end).toBeLessThan(SHOWN_MS);
            expect(confettiFrame(piece, piece.end - 1, BOTTOM)?.y).toBeGreaterThan(BOTTOM + 20);
        });
    });

    it('is in the air in the still picture', () => {
        expect(CONFETTI.every(piece => confettiFrame(piece, STILL_MS, BOTTOM) !== null)).toBe(true);
    });
});
