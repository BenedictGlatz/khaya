import { calculateKatchMcArdleBMR, currentBodyFat, fatFreeMass, isBodyFatPercent, parseBodyFat } from './bodyFat';
import type { WeightHistory } from '@core/storage/types';

const weighIn = (weight: number, percent?: number) => ({
    weight,
    timestamp: '2026-12-01T07:00:00.000Z',
    ...(percent === undefined ? {} : { bodyFat: { percent, source: 'manual' as const } }),
});

describe('parseBodyFat', () => {
    it('reads a typed percentage with a comma or a % sign, to one decimal', () => {
        expect(parseBodyFat('18,46')).toBe(18.5);
        expect(parseBodyFat(' 20 % ')).toBe(20);
    });

    it('refuses an empty field and values no body has', () => {
        expect(parseBodyFat('')).toBeNull();
        expect(parseBodyFat('abc')).toBeNull();
        expect(parseBodyFat('2')).toBeNull();
        expect(parseBodyFat('75')).toBeNull();
        expect(isBodyFatPercent(Number.NaN)).toBe(false);
    });
});

describe('fatFreeMass and calculateKatchMcArdleBMR', () => {
    it('takes the fat off the weight, and gives the BMR from what is left', () => {
        expect(fatFreeMass(80, 20)).toBe(64);
        // 370 + 21.6 × 64 = 1752.4
        expect(calculateKatchMcArdleBMR(64)).toBe(1752);
    });
});

describe('currentBodyFat', () => {
    it('takes the latest weigh-in that has a body fat', () => {
        const history: WeightHistory = {
            '2026-11-01': weighIn(81, 21),
            '2026-12-01': weighIn(80, 19.5),
            '2026-12-10': weighIn(79.5),
        };
        expect(currentBodyFat(history, '2026-12-20')).toBe(19.5);
    });

    it('leaves out a body fat older than 90 days, and one in the future', () => {
        expect(currentBodyFat({ '2026-09-01': weighIn(81, 21) }, '2026-12-20')).toBeNull();
        expect(currentBodyFat({ '2026-12-21': weighIn(81, 21) }, '2026-12-20')).toBeNull();
        expect(currentBodyFat({}, '2026-12-20')).toBeNull();
    });
});
