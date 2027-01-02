import { halfAt } from './cone';
import { drawerLayout, pyramidLayout } from './pyramidLayout';

const ALL = ['contacts', 'sleep', 'food', 'movement'] as const;
const PHONE = 390;

describe('where the parts of the points pyramid lie (#623)', () => {
    it('stacks the layers as the design does', () => {
        const { layers, foundationY } = pyramidLayout(PHONE, ALL);
        expect(layers.map(({ height }) => height)).toEqual([48, 52, 56, 66]);
        expect(layers.map(({ y }) => y)).toEqual([115, 168, 225, 286]);
        expect(foundationY).toBe(357);
    });

    it('keeps the foundation as wide as the sheet when layers are missing', () => {
        const { layers, foundationY, cone } = pyramidLayout(PHONE, ['food', 'movement']);
        expect(foundationY).toBeCloseTo(357);
        expect(halfAt(cone, foundationY + 84)).toBeCloseTo(192, 0);
        expect((layers[1]?.height ?? 0) / (layers[0]?.height ?? 1)).toBeCloseTo(66 / 56);
        expect(pyramidLayout(PHONE, []).foundationY).toBe(115);
    });

    it('shrinks sideways on a narrow phone and stops growing on a wide screen', () => {
        expect(pyramidLayout(375, ALL).cone.scale).toBeCloseTo(375 / 390);
        expect(pyramidLayout(375, ALL).foundationY).toBe(357);
        expect(pyramidLayout(1200, ALL).cone.centre).toBe(215);
    });

    it('goes on from the flanks of a wide layer, and gives a narrow one a slab with room for words', () => {
        const { cone, layers } = pyramidLayout(PHONE, ALL);
        const lowerOf = (index: number): number => (layers[index]?.y ?? 0) + (layers[index]?.height ?? 0);
        const wide = drawerLayout(cone, lowerOf(3), 3);
        expect(halfAt(wide.tray, 0)).toBeCloseTo(halfAt(cone, lowerOf(3)) - 5);
        expect(wide.trayTop).toBeLessThan(0);
        expect(wide.height).toBe(122);
        for (const index of [0, 1, 2]) {
            const narrow = drawerLayout(cone, lowerOf(index), 1);
            expect(2 * halfAt(narrow.tray, 0)).toBeCloseTo(300);
            expect(narrow.trayTop).toBeGreaterThanOrEqual(0);
            expect(narrow.trayBottom).toBeLessThan(narrow.height);
        }
        const small = pyramidLayout(375, ALL);
        expect(2 * halfAt(drawerLayout(small.cone, lowerOf(0), 1).tray, 0)).toBeCloseTo(300);
    });
});
