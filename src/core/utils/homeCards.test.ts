import { DEFAULT_HOME_CARDS, clampWaterGoal, normalizeHomeCards } from './homeCards';

describe('normalizeHomeCards', () => {
    it('gives the default without a stored setting', () => {
        expect(normalizeHomeCards(null)).toEqual(DEFAULT_HOME_CARDS);
        expect(normalizeHomeCards('nonsense')).toEqual(DEFAULT_HOME_CARDS);
    });

    it('keeps a stored order and drops unknown or doubled cards', () => {
        expect(normalizeHomeCards({ order: ['weight', 'radio', 'today', 'weight', 'phase', 'water'], hidden: ['today', 'radio'] }))
            .toEqual({ order: ['weight', 'today', 'phase', 'water', 'stress'], hidden: ['today', 'stress'] });
    });

    it('adds cards the stored setting does not know yet at the end, off if they start off', () => {
        expect(normalizeHomeCards({ order: ['today', 'phase', 'weight'], hidden: [] }))
            .toEqual({ order: ['today', 'phase', 'weight', 'water', 'stress'], hidden: ['water', 'stress'] });
    });
});

describe('clampWaterGoal', () => {
    it('keeps the goal a whole number within the limits', () => {
        expect(clampWaterGoal(0)).toBe(1);
        expect(clampWaterGoal(7.6)).toBe(8);
        expect(clampWaterGoal(99)).toBe(24);
    });
});
