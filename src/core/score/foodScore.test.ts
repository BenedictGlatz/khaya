import { energyShare, foodResult, micronutrientShare } from './foodScore';
import type { FoodDay } from './foodScore';
import { shareOut } from './scoreParts';
import { GOOD_FOOD, NO_FOOD, micronutrientsAt, partOf, sugarFibreOf } from './scoreExamples.test-helper';

const MAN = { gender: 'M', age: 30 };
const partsOf = (change: Partial<FoodDay>, person = MAN): ReturnType<typeof shareOut> => shareOut([foodResult({ ...GOOD_FOOD, ...change }, person, 1)], 250);

describe('energyShare', () => {
    const adult = (calories: number, target = 2000): number => energyShare(calories, target, false);

    it('gives everything near the target, and less on both sides', () => {
        expect([1800, 2000, 2200].map(calories => adult(calories))).toEqual([1, 1, 1]);
        expect(adult(1400)).toBeCloseTo(0.5);
        expect(adult(2600)).toBeCloseTo(0.5);
        expect([0, 1000, 3000].map(calories => adult(calories))).toEqual([0, 0, 0]);
    });

    it('never gives everything below the least the app recommends', () => {
        expect(adult(1200, 1200)).toBe(1);
        expect(adult(1100, 1200)).toBeLessThan(1);
        expect(adult(1180, 1300)).toBeLessThan(1);
    });

    it('does not hold more than the target against minors', () => {
        expect(energyShare(3500, 2000, true)).toBe(1);
        expect(energyShare(1400, 2000, true)).toBeCloseTo(0.5);
    });
});

describe('foodResult', () => {
    it('shares 25 points out as decided', () => {
        const parts = partsOf({});
        const max = (['energy', 'water', 'protein', 'sugar', 'fibre', 'fat', 'carbs', 'micronutrients'] as const).map(key => partOf(parts, key).max);
        expect(max).toEqual([12, 3, 2.5, 2, 2, 0.5, 0.5, 2.5]);
        expect(partOf(parts, 'food').points).toBe(25);
    });

    it('gives nothing but the points for water without a ticked-off meal', () => {
        const parts = partsOf(NO_FOOD);
        expect(partOf(parts, 'food')).toMatchObject({ points: partOf(parts, 'water').points, max: 25 });
    });

    it('gives less sugar points above the limit, 108 g at 2,400 kcal, and none at twice as much', () => {
        const sugar = (grams: number): number => partOf(partsOf({ sugarFibre: sugarFibreOf(grams, 34) }), 'sugar').points;
        expect([20, 108, 162, 216, 300].map(sugar)).toEqual([2, 2, 1, 0, 0]);
    });

    it('gives all fibre points from 30 g on', () => {
        const fibre = (grams: number): number => partOf(partsOf({ sugarFibre: sugarFibreOf(60, grams) }), 'fibre').points;
        expect([0, 15, 30, 70].map(fibre)).toEqual([0, 1, 2, 2]);
    });

    it('leaves the points of unknown values to the others', () => {
        const parts = partsOf({ sugarFibre: sugarFibreOf(null, null), micronutrients: micronutrientsAt(null) });
        expect(partOf(parts, 'food').points).toBe(25);
        expect((['sugar', 'fibre', 'micronutrients'] as const).map(key => partOf(parts, key).isCounted)).toEqual([false, false, false]);
    });

    it('counts a sum with gaps only where the gap cannot make it better', () => {
        const low = partsOf({ sugarFibre: sugarFibreOf(60, 20, 1) });
        expect([partOf(low, 'sugar').isCounted, partOf(low, 'fibre').isCounted]).toEqual([false, false]);
        const high = partsOf({ sugarFibre: sugarFibreOf(300, 32, 1) });
        expect([partOf(high, 'sugar').points, partOf(high, 'fibre').points]).toEqual([0, partOf(high, 'fibre').max]);
    });

    it('does not take sugar, fibre, vitamins or too much energy into account for minors', () => {
        const parts = partsOf({ sugarFibre: sugarFibreOf(300, 5), eaten: { ...GOOD_FOOD.eaten, calories: 3600 } }, { gender: 'M', age: 16 });
        expect(partOf(parts, 'food').points).toBe(25);
    });

    it('gives nothing for pills without food', () => {
        const parts = partsOf({ ...NO_FOOD, micronutrients: micronutrientsAt(1) });
        expect(partOf(parts, 'food').points).toBe(partOf(parts, 'water').points);
    });

    it('leaves the points of uncounted water to the food (#622)', () => {
        const parts = shareOut([foodResult(GOOD_FOOD, MAN)], 250);
        expect(partOf(parts, 'water').isCounted).toBe(false);
        expect(partOf(parts, 'food').points).toBe(25);
    });
});

describe('micronutrientShare', () => {
    it('gives everything as soon as no amount is low', () => {
        expect(micronutrientShare(micronutrientsAt(0.75), MAN)).toBe(1);
        expect(micronutrientShare(micronutrientsAt(0.375), MAN)).toBeCloseTo(0.5);
    });

    it('leaves out a low amount with gaps, and gives nothing above an upper limit', () => {
        expect(micronutrientShare(micronutrientsAt(1, { iron: { food: 1, withoutValue: 2 } }), MAN)).toBe(1);
        expect(micronutrientShare(micronutrientsAt(1, { vitaminD: { supplements: 500 } }), MAN)).toBeCloseTo(11 / 12);
    });

    it('judges nothing for minors or without values', () => {
        expect(micronutrientShare(micronutrientsAt(1), { gender: 'M', age: 16 })).toBeNull();
        expect(micronutrientShare(micronutrientsAt(null), MAN)).toBeNull();
    });
});
