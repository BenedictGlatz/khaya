import { HINT_LINE, headingLine, layOutSack, layOutWorld, shuffled } from './choiceLayout';
import type { Box, ChoiceRoom } from './choiceLayout';

const ROOMS: ChoiceRoom[] = [
    { width: 360, height: 548, top: 0 }, { width: 390, height: 752, top: 0 }, { width: 393, height: 718, top: 59 }, { width: 430, height: 840, top: 0 },
];
const bottom = ({ y, height }: Box): number => y + height;

describe.each(ROOMS.map((room) => [`${room.width}x${room.height}`, room] as const))('the seed choice in %s', (_name, room) => {
    it('keeps the seeds on the screen, equally large and apart', () => {
        const { seeds } = layOutSack(room);
        const middles = seeds.map(({ x, y, width }) => [x + width / 2, y + width / 2] as const);
        for (const seed of seeds) {
            expect(seed.x).toBeGreaterThanOrEqual(0);
            expect(seed.x + seed.width).toBeLessThanOrEqual(room.width);
            expect(bottom(seed)).toBeLessThan(room.height);
            expect(seed.width).toBe(seeds[0].width);
        }
        const [first, second, third] = middles;
        const apart = (a = [0, 0] as readonly [number, number], b = [0, 0] as readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        for (const distance of [apart(first, second), apart(first, third), apart(second, third)]) expect(distance).toBeGreaterThan(seeds[0].width);
    });

    it('keeps the closed sack below its text and above the hint', () => {
        const layout = layOutSack(room);
        expect(layout.closed.y).toBeGreaterThan(layout.introTop + 90);
        expect(layout.hintTop).toBeGreaterThan(bottom(layout.closed));
    });

    it('lays the seeds in the middle between the question and the hint, clear of both', () => {
        const { questionTop, secondHintBottom, seeds: [first, second, third] } = layOutSack(room);
        const [above, below] = [first.y - questionTop - headingLine(room), room.height - secondHintBottom - HINT_LINE - bottom(third)];
        expect(above).toBeCloseTo(below);
        expect(above).toBeGreaterThan(0);
        expect(first.y).toBe(second.y);
        expect(first.x + second.x + second.width).toBeCloseTo(room.width);
    });

    it('keeps the large sack below the question', () => {
        const { questionTop, open } = layOutSack(room);
        // Its neck begins at about a sixth of the drawing.
        expect(open.y + open.height * 0.1).toBeGreaterThan(questionTop + 31);
    });

    it('never covers the other seeds with the button to plant', () => {
        const { others, seed } = layOutWorld(room);
        // The button and the two lines below it, from the bottom up.
        const buttonTop = room.height - 14 - 2 * 19 - 9 - 56;
        for (const other of others) {
            expect(bottom(other)).toBeLessThan(buttonTop);
            expect(other.y).toBeGreaterThanOrEqual(bottom(seed));
        }
    });
});

describe('shuffled', () => {
    it('keeps every seed, whatever chance says', () => {
        for (const value of [0, 0.4, 0.999]) expect([...shuffled(['a', 'b', 'c'], () => value)].sort()).toEqual(['a', 'b', 'c']);
    });

    it('gives every order about as often', () => {
        const counts: Record<string, number> = {};
        for (let count = 0; count < 6000; count += 1) {
            const order = shuffled(['a', 'b', 'c']).join('');
            counts[order] = (counts[order] ?? 0) + 1;
        }
        expect(Object.keys(counts)).toHaveLength(6);
        for (const count of Object.values(counts)) expect(Math.abs(count - 1000)).toBeLessThan(200);
    });
});
