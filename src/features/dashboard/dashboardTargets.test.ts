import { normalizeProfileSettings } from '@core/calculations';
import type { UserProfile } from '@core/storage/types';
import { FALLBACK_TARGETS, dailyTargets, greetingKey } from './dashboardTargets';

const profile: UserProfile = {
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: normalizeProfileSettings(null),
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
};

describe('greetingKey', () => {
    it('changes at noon and at six', () => {
        expect(greetingKey(0)).toBe('goodMorning');
        expect(greetingKey(11)).toBe('goodMorning');
        expect(greetingKey(12)).toBe('goodAfternoon');
        expect(greetingKey(17)).toBe('goodAfternoon');
        expect(greetingKey(18)).toBe('goodEvening');
    });
});

describe('dailyTargets', () => {
    it('falls back while the profile or the weight is missing', () => {
        expect(dailyTargets(null, 80, 'bulk')).toEqual(FALLBACK_TARGETS);
        expect(dailyTargets(profile, null, 'bulk')).toEqual(FALLBACK_TARGETS);
    });

    it('falls back when the day does not add up to 24 hours', () => {
        const brokenDay = { ...profile, activities: { sleep: 8, sitLie: 0, sit: 0, sitWalk: 0, walkStand: 0, stressful: 0 } };
        expect(dailyTargets(brokenDay, 80, 'bulk')).toEqual(FALLBACK_TARGETS);
    });

    it('gives a bulk more calories than a cut', () => {
        const bulk = dailyTargets(profile, 80, 'bulk');
        const cut = dailyTargets(profile, 80, 'cut');
        expect(bulk.calories).toBeGreaterThan(cut.calories);
        expect(bulk.protein).toBeGreaterThan(0);
    });

    it('follows the weight it is given, not the weight stored at setup', () => {
        expect(dailyTargets(profile, 90, 'maintenance').calories)
            .toBeGreaterThan(dailyTargets(profile, 70, 'maintenance').calories);
    });
});
