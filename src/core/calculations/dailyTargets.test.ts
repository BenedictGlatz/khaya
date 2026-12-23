import { normalizeProfileSettings } from '@core/calculations';
import type { UserProfile } from '@core/storage/types';
import { FALLBACK_TARGETS, dailyTargets, profileTdee } from './dailyTargets';

const profile: UserProfile = {
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: normalizeProfileSettings(null),
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
};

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

    it('works from the fat-free mass once the body fat is known (#319)', () => {
        const lean = dailyTargets(profile, 80, 'cut', 20);
        // 64 kg fat-free mass: protein 2.2 g per kg of the 75.3 kg it would weigh at 15 % body fat, fat 64 × 1.
        expect(lean).toMatchObject({ protein: 166, fat: 64 });
        // A higher body fat leaves less fat-free mass, and so a lower BMR and target.
        expect(dailyTargets(profile, 80, 'cut', 30).calories).toBeLessThan(lean.calories);
    });

    it('takes the protein per kg the user set for the phase (#323)', () => {
        const ownProtein = { ...profile, settings: normalizeProfileSettings({ proteinPerKg: { cut: 2.5 } }) };
        expect(dailyTargets(ownProtein, 80, 'cut').protein).toBe(200);
    });

    it('adds the smart tracker\'s change of the phase while it is on (#316)', () => {
        const plain = dailyTargets(profile, 80, 'cut').calories;
        const smartTracker = { mode: 'auto', adjustment: { phase: 'cut', kcal: -150, changedOn: '2026-12-20' } };
        const tracked = { ...profile, settings: normalizeProfileSettings({ smartTracker }) };
        expect(dailyTargets(tracked, 80, 'cut').calories).toBe(plain - 150);
        expect(dailyTargets(tracked, 80, 'bulk').calories).toBe(dailyTargets(profile, 80, 'bulk').calories);
    });

    it('eats at maintenance on a refeed day of a cut, the extra as carbs (#446)', () => {
        const settings = normalizeProfileSettings({ goalPhase: 'cut', refeedOn: true, refeedDays: ['2026-12-26'] });
        const onRefeed = { ...profile, settings };
        const usual = dailyTargets(onRefeed, 80, 'cut', null, { date: '2026-12-25' });
        const refeed = dailyTargets(onRefeed, 80, 'cut', null, { date: '2026-12-26' });
        const extra = refeed.calories - usual.calories;
        expect(refeed.calories).toBe(profileTdee(onRefeed, 80, null));
        expect(refeed).toMatchObject({ protein: usual.protein, fat: usual.fat, carbs: usual.carbs + Math.floor(extra / 4) });
        expect(dailyTargets(onRefeed, 80, 'cut')).toEqual(usual);
        expect(dailyTargets(onRefeed, 80, 'bulk', null, { date: '2026-12-26' })).toEqual(dailyTargets(onRefeed, 80, 'bulk'));
    });

    it('follows the weight it is given, not the weight stored at setup', () => {
        expect(dailyTargets(profile, 90, 'maintenance').calories)
            .toBeGreaterThan(dailyTargets(profile, 70, 'maintenance').calories);
    });
});
