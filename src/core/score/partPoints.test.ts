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

    it('names where most is open, and nothing on a full day', () => {
        expect(mostOpen([{ key: 'food', points: 20, max: 25 }, { key: 'sleep', points: 5, max: 20 }])?.key).toBe('sleep');
        expect(mostOpen([{ key: 'food', points: 24.6, max: 25 }])).toBeNull();
        expect(mostOpen([])).toBeNull();
    });
});
