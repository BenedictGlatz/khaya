import { groundPath, halfAt, lipPath, piecePath, pointAt, sagAt, sidePath, tipPath, wavePath } from './cone';
import type { Cone } from './cone';

// The cone of the design at the width it was drawn for.
const CONE: Cone = { centre: 195, top: 30, scale: 1, slope: 0.428, head: 16, bow: 10 };
const numbers = (path: string): number[] => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('the cone of the points pyramid (#623)', () => {
    it('gets wider evenly from the top down, by the width of the sheet', () => {
        expect(halfAt(CONE, 30)).toBe(16);
        expect(halfAt(CONE, 130)).toBeCloseTo(58.8);
        expect(halfAt({ ...CONE, scale: 0.5 }, 130)).toBeCloseTo(29.4);
        // The line hangs down in proportion to its width, whatever the width of the sheet.
        expect(sagAt(CONE, 130)).toBeCloseTo(3.267, 2);
        expect(sagAt({ ...CONE, scale: 0.5 }, 130)).toBeCloseTo(sagAt(CONE, 130));
    });

    it('finds points on a bowed line: the flanks at its height, the middle below', () => {
        expect(pointAt(CONE, 0, 130)[0]).toBeCloseTo(195 - 58.8);
        expect(pointAt(CONE, 0, 130)[1]).toBe(130);
        expect(pointAt(CONE, 1, 130)[0]).toBeCloseTo(195 + 58.8);
        const [x, y] = pointAt(CONE, 0.5, 130);
        expect(x).toBe(195);
        expect(y).toBeCloseTo(130 + sagAt(CONE, 130));
    });

    it('draws what the design draws', () => {
        // The tip, the layer under it, the block in the middle and a cut, as the board Pyr3-A-dunkel has them. Only the tip's lower line hangs half a point
        // higher, as the same curve as the layers' lines.
        const same = (path: string, drawn: string): void => expect(numbers(path)).toEqual(numbers(drawn));
        same(tipPath(CONE, 110), 'M170.4 50.0C178.4 32.0 211.6 32.0 219.6 50.0L240.9 99.9Q245.2 110.0 234.2 111.1Q195.0 114.5 155.8 111.1Q144.8 110.0 149.1 99.9Z');
        same(piecePath(CONE, 115, 163), 'M138.3 125.1Q142.6 115.0 153.6 116.1Q195.0 119.7 236.4 116.1Q247.4 115.0 251.7 125.1L263.6 152.9Q267.9 163.0 256.9 164.1Q195.0 170.0 133.1 164.1Q122.1 163.0 126.4 152.9Z');
        same(
            piecePath(CONE, 357, 441, { from: 1 / 3, to: 2 / 3, gap: 2.5 }),
            'M144.0 375.7Q145.5 364.8 156.5 365.1Q195.0 366.2 233.5 365.1Q244.5 364.8 246.0 375.7L254.9 439.7Q256.5 450.6 245.5 450.9Q195.0 452.4 144.5 450.9Q133.5 450.6 135.1 439.7Z',
        );
        same(sidePath(CONE, 0.8, 100, 200, 'left'), 'M-40.0 100.0L222.6 100.0L248.3 200.0L-40.0 200.0Z');
    });

    it('cuts pieces beside each other with a gap between them', () => {
        const middleOf = (path: string): number => {
            const xs = numbers(path).filter((_value, index) => index % 2 === 0);
            return (Math.min(...xs) + Math.max(...xs)) / 2;
        };
        const [left, middle, right] = [0, 1, 2].map(index => piecePath(CONE, 357, 441, { from: index / 3, to: (index + 1) / 3, gap: 2.5 }));
        expect(middleOf(middle ?? '')).toBeCloseTo(195, 0);
        expect(195 - middleOf(left ?? '')).toBeCloseTo(middleOf(right ?? '') - 195, 0);
        const rightEdge = Math.max(...numbers(left ?? '').filter((_value, index) => index % 2 === 0));
        const nextEdge = Math.min(...numbers(middle ?? '').filter((_value, index) => index % 2 === 0));
        expect(nextEdge).toBeGreaterThan(pointAt(CONE, 1 / 3, 441)[0]);
        expect(rightEdge).toBeLessThan(pointAt(CONE, 1 / 3, 357)[0]);
    });

    it('cuts along a ray from the tip, so that a cut leans as the flanks do', () => {
        expect(numbers(sidePath(CONE, 0.5, 100, 200, 'left'))).toEqual([-40, 100, 195, 100, 195, 200, -40, 200]);
        const [, , upper, , lower] = numbers(sidePath(CONE, 0.9, 100, 200, 'right'));
        expect(lower).toBeGreaterThan(upper ?? 0);
        expect(numbers(sidePath(CONE, 0.9, 100, 200, 'right'))[0]).toBe(430);
    });

    it('draws a tube when it has no slope, for a drawer', () => {
        const tube: Cone = { ...CONE, top: 0, slope: 0, head: 138 };
        expect(halfAt(tube, 0)).toBe(halfAt(tube, 500));
        const [, , upper, , lower] = numbers(sidePath(tube, 0.47, 0, 34, 'left'));
        expect(upper).toBe(lower);
    });

    it('draws the lip, the water and the ground from side to side', () => {
        expect(lipPath(CONE, 163)).toMatch(/V193H/);
        expect(wavePath(0, 80, 50)).toBe('M0 50q10 -6 20 0t20 0t20 0t20 0');
        expect(groundPath(390, 24, 130)).toBe('M0 28C50 18 90 19 140 25S230 29 290 23 350 22 390 27V130H0Z');
        expect(groundPath(780, 24, 130)).toContain('780 27V130');
    });
});
