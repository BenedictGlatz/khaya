import { dayScore } from './dayScore';
import { mostOpen, readParts, storedPartsOf, sumParts, wholeParts } from './partPoints';
import { goodDay } from './scoreExamples.test-helper';

describe('the points of a day by where they come from (#563)', () => {
    it('keeps the named parts, which add up to the day, and reads them again', () => {
        const parts = readParts(JSON.parse(JSON.stringify(storedPartsOf(dayScore(goodDay())))));
        expect(parts?.map(({ key }) => key)).toEqual(expect.arrayContaining(['training', 'steps', 'food', 'sleep', 'contacts']));
        expect(parts?.reduce((sum, { max }) => sum + max, 0)).toBeCloseTo(100);
        expect(parts?.reduce((sum, { points }) => sum + points, 0)).toBeCloseTo(100);
    });

    it('leaves out a part that is not counted', () => {
        const parts = readParts(storedPartsOf(dayScore({ ...goodDay(), nights: null })));
        expect(parts?.some(({ key }) => key === 'sleep')).toBe(false);
        expect(parts?.reduce((sum, { max }) => sum + max, 0)).toBeCloseTo(100);
    });

    it('reads nothing out of what is broken', () => {
        expect(readParts(undefined)).toBeNull();
        expect(readParts('x')).toBeNull();
        expect(readParts({ food: [1], sleep: 'a', steps: [1, 0] })).toBeNull();
        expect(readParts({ food: [-3, 25], other: [1, 2] })).toEqual([{ key: 'food', points: 0, max: 25 }]);
    });

    it('adds days up, also where a part is missing on one', () => {
        const food = { key: 'food', points: 10, max: 25 } as const;
        const sleep = { key: 'sleep', points: 20, max: 20 } as const;
        expect(sumParts([[food, sleep], [food]])).toEqual([{ key: 'food', points: 20, max: 50 }, sleep]);
        expect(sumParts([])).toEqual([]);
    });

    it('shows whole numbers that still add up', () => {
        const parts = (['training', 'steps', 'food', 'sleep'] as const).map(key => ({ key, points: 2.5, max: 25 }));
        expect(wholeParts(parts).reduce((sum, { points }) => sum + points, 0)).toBe(10);
    });

    it('keeps the sum when a part is full and its most is rounded down', () => {
        const parts = wholeParts([{ points: 12.4, max: 12.4 }, { points: 7.2, max: 7.6 }, { points: 20.1, max: 20.1 }]);
        expect(parts.map(({ max }) => max)).toEqual([12, 8, 20]);
        expect(parts.map(({ points }) => points)).toEqual([12, 8, 20]);
    });

    it('fits the parts of a part to the whole number shown for it', () => {
        const parts = [{ points: 9.4, max: 12 }, { points: 1.1, max: 3 }, { points: 6.2, max: 7.5 }, { points: 2.2, max: 2.5 }];
        expect(wholeParts(parts, { points: 18, max: 25 }).map(({ points }) => points)).toEqual([9, 1, 6, 2]);
        expect(wholeParts(parts, { points: 19, max: 25 }).map(({ points }) => points)).toEqual([10, 1, 6, 2]);
        expect(wholeParts(parts, { points: 19, max: 25 }).map(({ max }) => max)).toEqual([12, 3, 8, 2]);
    });

    it('names where most is open, and nothing on a full day', () => {
        expect(mostOpen([{ key: 'food', points: 20, max: 25 }, { key: 'sleep', points: 5, max: 20 }])?.key).toBe('sleep');
        expect(mostOpen([{ key: 'food', points: 24.6, max: 25 }])).toBeNull();
        expect(mostOpen([])).toBeNull();
    });
});
