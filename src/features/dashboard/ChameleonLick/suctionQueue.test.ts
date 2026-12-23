import { queuePlaces } from './suctionQueue';
import type { QueuedPiece } from './suctionQueue';

const at = (y: number, more: Partial<QueuedPiece> = {}): QueuedPiece => ({ middle: { x: 195, y }, isLast: false, isShown: true, ...more });

describe('queuePlaces', () => {
    it('takes the nearest piece first and the chameleon\'s card last', () => {
        const places = queuePlaces(new Map([[1, at(60)], [2, at(300, { isLast: true })], [3, at(520)], [4, at(780)]]), { x: 200, y: 505 });
        expect([...places.keys()]).toEqual([3, 4, 1, 2]);
        expect(places.get(3)).toBe(0);
        expect(places.get(2)).toBe(1);
    });

    it('does not count what cannot be seen', () => {
        const places = queuePlaces(new Map([[1, at(500)], [2, at(1500, { isShown: false })], [3, at(100)]]), { x: 200, y: 505 });
        expect(places.has(2)).toBe(false);
        expect(places.get(3)).toBe(1);
    });
});
