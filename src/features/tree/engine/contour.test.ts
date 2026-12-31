import { contourPath, fieldValueAt } from './contour';

// A field of 5 by 5 cells that grows from its middle.
const grid = { x: 100, y: 200, cell: 10, columns: 5, rows: 5 };
const field = Float32Array.from({ length: 25 }, (_, index) => Math.hypot((index % 5) - 2, Math.floor(index / 5) - 2));
const numbersOf = (path: string): number[] => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('contourPath', () => {
    it('is empty when no cell is inside', () => {
        expect(contourPath(grid, field, -1)).toBe('');
    });

    it('draws one closed line around the cells inside', () => {
        const path = contourPath(grid, field, 1.2);
        expect(path.match(/M/g)).toHaveLength(1);
        expect(path.endsWith('z')).toBe(true);
        const numbers = numbersOf(path);
        const xs = numbers.filter((_, index) => index % 2 === 0);
        const ys = numbers.filter((_, index) => index % 2 === 1);
        // The middle cell is at 120, 220.
        expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(120, 0);
        expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(220, 0);
        expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(30);
    });

    it('grows with the limit', () => {
        const width = (limit: number): number => {
            const xs = numbersOf(contourPath(grid, field, limit)).filter((_, index) => index % 2 === 0);
            return Math.max(...xs) - Math.min(...xs);
        };
        expect(width(2)).toBeGreaterThan(width(1.2));
    });

    it('draws two lines around two places', () => {
        const two = new Float32Array(25).fill(1);
        two[0] = 0;
        two[24] = 0;
        expect(contourPath(grid, two, 0.5).match(/M/g)).toHaveLength(2);
    });
});

describe('fieldValueAt', () => {
    it('reads between cells, and grows with the distance outside', () => {
        expect(fieldValueAt(grid, field, 2.5, 2)).toBeCloseTo(0.5);
        expect(fieldValueAt(grid, field, 14, 2)).toBeGreaterThan(90);
    });
});
