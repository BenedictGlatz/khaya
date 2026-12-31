import { clampGlassesPerHour, clampWaterGoal, formatLitres, normalizeWaterCardMode, recommendedWaterGlasses, waterGoalForDay } from './water';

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

describe('normalizeWaterCardMode', () => {
    it('counts glasses unless told to only show (#527)', () => {
        expect(normalizeWaterCardMode('show')).toBe('show');
        for (const stored of ['track', 'other', null, undefined, 1]) expect(normalizeWaterCardMode(stored)).toBe('track');
    });
});

describe('waterGoalForDay', () => {
    it('prefers the own goal and adds what a sauna costs', () => {
        expect(waterGoalForDay(null, 100)).toBe(10);
        expect(waterGoalForDay(12, 100)).toBe(12);
        expect(waterGoalForDay(12, 100, 2)).toBe(14);
        expect(waterGoalForDay(null, 80, 4)).toBe(12);
    });

    it('adds half a litre for each strenuous hour, two litres at most (#421)', () => {
        expect(waterGoalForDay(null, 80, 0, 1.5)).toBe(11);
        expect(waterGoalForDay(10, 80, 4, 1)).toBe(16);
        expect(waterGoalForDay(null, 80, 0, 9)).toBe(16);
    });

    it('adds the user\'s own amount per strenuous hour (#438)', () => {
        expect(waterGoalForDay(null, 80, 0, 1.5, 4)).toBe(14);
        expect(waterGoalForDay(null, 80, 0, 9, 4)).toBe(24);
        expect(clampGlassesPerHour(0)).toBe(1);
        expect(clampGlassesPerHour(20)).toBe(8);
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
