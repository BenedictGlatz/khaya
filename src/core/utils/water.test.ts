import { clampWaterGoal, formatLitres, recommendedWaterGlasses, waterGoalForDay } from './water';

describe('recommendedWaterGlasses', () => {
    it('follows the body weight in whole glasses', () => {
        // 80 kg × 25 ml = 2 l; 100 kg: 2.5 l.
        expect(recommendedWaterGlasses(80)).toBe(8);
        expect(recommendedWaterGlasses(100)).toBe(10);
    });

    it('never recommends less than 1.5 l, and 2 l without a weight', () => {
        expect(recommendedWaterGlasses(45)).toBe(6);
        expect(recommendedWaterGlasses(null)).toBe(8);
        expect(recommendedWaterGlasses(0)).toBe(8);
    });
});

describe('waterGoalForDay', () => {
    it('prefers the own goal and adds a litre on a sauna day', () => {
        expect(waterGoalForDay(null, 100, false)).toBe(10);
        expect(waterGoalForDay(12, 100, false)).toBe(12);
        expect(waterGoalForDay(12, 100, true)).toBe(16);
        expect(waterGoalForDay(null, 80, true)).toBe(12);
    });

    it('adds half a litre for each strenuous hour, two litres at most (#421)', () => {
        expect(waterGoalForDay(null, 80, false, 1.5)).toBe(11);
        expect(waterGoalForDay(10, 80, true, 1)).toBe(16);
        expect(waterGoalForDay(null, 80, false, 9)).toBe(16);
    });
});

describe('clampWaterGoal and formatLitres', () => {
    it('keeps a goal within the limits', () => {
        expect(clampWaterGoal(0)).toBe(1);
        expect(clampWaterGoal(40)).toBe(24);
        expect(clampWaterGoal(7.6)).toBe(8);
    });

    it('writes litres with the language\'s decimal mark', () => {
        expect(formatLitres(8, 'en')).toBe('2.0');
        expect(formatLitres(7, 'de')).toBe('1,75');
    });
});
