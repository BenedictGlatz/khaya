import { dragOrder, nearestPlace } from './dragOrder';

describe('nearestPlace', () => {
    // Four rows, 50 px apart.
    const centers = [25, 75, 125, 175];

    it('stays at the start while the finger moves less than half a row', () => {
        expect(nearestPlace(centers, 1, 20)).toBe(1);
        expect(nearestPlace(centers, 1, -20)).toBe(1);
    });

    it('follows the finger down and up, and stops at the ends', () => {
        expect(nearestPlace(centers, 0, 110)).toBe(2);
        expect(nearestPlace(centers, 3, -140)).toBe(0);
        expect(nearestPlace(centers, 1, 900)).toBe(3);
        expect(nearestPlace(centers, 1, -900)).toBe(0);
    });
});

describe('dragOrder', () => {
    it('keeps the order without a dragged row', () => {
        expect(dragOrder(3, null, 0)).toEqual([0, 1, 2]);
    });

    it('shows the dragged row at its current place', () => {
        expect(dragOrder(4, 0, 2)).toEqual([1, 2, 0, 3]);
        expect(dragOrder(4, 3, 0)).toEqual([3, 0, 1, 2]);
        expect(dragOrder(4, 1, 1)).toEqual([0, 1, 2, 3]);
    });
});
