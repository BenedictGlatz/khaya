import type { TreeRecords } from './growth';
import { firstPlanting, pointsOfDay, treeOf, wateringId } from './growth';

const TODAY = '2027-03-28';
const records = (parts: Partial<TreeRecords>): TreeRecords => ({ plantings: {}, waterings: {}, points: {}, ...parts });
const poured = (date: string, device: string, points: number) => ({ [wateringId(date, device)]: { date, points } });

describe('treeOf', () => {
    it('is nothing before anything happened', () => {
        expect(treeOf(records({}), TODAY)).toEqual({ planting: null, heightCm: 0, todayCm: 0, waitingPoints: 0, todayPoints: 0 });
    });

    it('adds up what every device poured, on every day', () => {
        const waterings = { ...poured('2027-03-27', 'phone', 100), ...poured(TODAY, 'phone', 50), ...poured(TODAY, 'pc', 20) };
        expect(treeOf(records({ waterings, points: { '2027-03-27': 100, [TODAY]: 90 } }), TODAY)).toMatchObject({ heightCm: 170, todayCm: 70, waitingPoints: 20, todayPoints: 90 });
    });

    it('lets points wait over the days, without an end', () => {
        expect(treeOf(records({ points: { '2025-01-01': 100, '2026-01-01': 40, [TODAY]: 5 } }), TODAY).waitingPoints).toBe(145);
    });

    it('begins today anew at the next day', () => {
        const waterings = poured('2027-03-27', 'phone', 100);
        expect(treeOf(records({ waterings }), '2027-03-27').todayCm).toBe(100);
        expect(treeOf(records({ waterings }), TODAY)).toMatchObject({ heightCm: 100, todayCm: 0 });
    });

    it('keeps its height when a day is corrected downwards, and takes that from the next points', () => {
        const waterings = poured('2027-03-27', 'phone', 80);
        const corrected = { '2027-03-27': 50 };
        expect(treeOf(records({ waterings, points: corrected }), TODAY)).toMatchObject({ heightCm: 80, waitingPoints: 0 });
        expect(treeOf(records({ waterings, points: { ...corrected, [TODAY]: 20 } }), TODAY)).toMatchObject({ heightCm: 80, waitingPoints: 0 });
        expect(treeOf(records({ waterings, points: { ...corrected, [TODAY]: 45 } }), TODAY)).toMatchObject({ heightCm: 80, waitingPoints: 15 });
    });

    it('adds the bonus after a smoke-free month, which is more than a day can give (#568)', () => {
        expect(treeOf(records({ points: { [TODAY]: 40, smokeFree: 700 } }), TODAY)).toMatchObject({ waitingPoints: 740, todayPoints: 40 });
        expect(treeOf(records({ points: { smokeFree: 99999 } }), TODAY).waitingPoints).toBe(3000);
    });

    it('counts a day with 100 points at most and passes over broken numbers', () => {
        const broken = { a: 250, b: -20, c: Number.NaN, d: 'x' as unknown as number };
        expect(treeOf(records({ points: broken, waterings: { x: { date: TODAY, points: Number.NaN } } }), TODAY)).toMatchObject({ heightCm: 0, waitingPoints: 100 });
        expect(pointsOfDay(33.4)).toBe(33);
    });
});

describe('firstPlanting', () => {
    const early = { seed: 'moon', plantedAt: '2027-01-01T08:00:00.000Z' } as const;
    const late = { seed: 'curl', plantedAt: '2027-01-02T08:00:00.000Z' } as const;

    it('is the earliest, whichever device it comes from', () => {
        expect(firstPlanting({ a: late, b: early })).toEqual({ ...early, id: 'b' });
        expect(firstPlanting({ b: early, a: late })).toEqual({ ...early, id: 'b' });
    });

    it('is the same on every device also when two planted in the same moment', () => {
        const other = { ...early, seed: 'lantern' } as const;
        expect(firstPlanting({ b: early, a: other })?.seed).toBe('lantern');
        expect(firstPlanting({ a: other, b: early })?.seed).toBe('lantern');
    });

    it('passes over a seed this version does not know', () => {
        expect(firstPlanting({ a: { seed: 'cloud' as 'moon', plantedAt: '2026-01-01' }, b: late })?.seed).toBe('curl');
    });
});
