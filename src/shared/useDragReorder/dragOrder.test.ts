import { dragOrder, nearestPlace, roomShift } from './dragOrder';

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

describe('roomShift', () => {
    const centers = [25, 75, 125, 175];

    it('moves the rows the dragged one passed by one place, towards where it came from', () => {
        // Row 0 dragged down to place 2: rows 1 and 2 move up.
        expect([0, 1, 2, 3].map(row => roomShift(row, 0, 2, centers))).toEqual([0, -50, -50, 0]);
        // Row 3 dragged up to place 1: rows 1 and 2 move down.
        expect([0, 1, 2, 3].map(row => roomShift(row, 3, 1, centers))).toEqual([0, 50, 50, 0]);
    });

    it('moves nothing while the dragged row is still at its place', () => {
        expect([0, 1, 2, 3].map(row => roomShift(row, 2, 2, centers))).toEqual([0, 0, 0, 0]);
    });
});
