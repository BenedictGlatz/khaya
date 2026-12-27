import { normalizeProfileSettings } from '@core/calculations';
import { DEFAULT_WEEK_START_DAY } from '@core/utils/dates';
import type { UserProfile, WeightEntry } from '@core/storage/types';
import {
    clampPhasePercent,
    mergeSettings,
    phaseCalories,
    resolvePhasePercent,
    resolveRangeLimiter,
    sanitizePercentText,
    sanitizeRangeText,
    sliderPercent,
    stepPhasePercent,
    stepRangeLimiter,
    toEditableSettings,
    userTdee,
    stepProteinPerKg,
} from './phaseSettings';

const profile: UserProfile = {
    name: 'Sam', birthday: '1990-01-01', gender: 'M', height: 180, weight: 80, kcalAdjustment: 0, gymCost: 0,
    settings: normalizeProfileSettings(null),
    activities: { sleep: 8, sitLie: 0, sit: 9, sitWalk: 3, walkStand: 2, stressful: 2 },
};
const weighIn: WeightEntry = { date: '2026-01-01', weight: 80, timestamp: '2026-01-01T08:00:00.000Z' };

describe('clampPhasePercent', () => {
    it('keeps bulk between 0 and 50', () => {
        expect(clampPhasePercent('bulk', 70)).toBe(50);
        expect(clampPhasePercent('bulk', -5)).toBe(0);
        expect(clampPhasePercent('bulk', 12)).toBe(12);
    });

    it('keeps cut between -50 and 0', () => {
        expect(clampPhasePercent('cut', -80)).toBe(-50);
        expect(clampPhasePercent('cut', 10)).toBe(0);
    });
});

describe('stepping', () => {
    it('steps a phase a percent at a time, within its limits', () => {
        expect(stepPhasePercent('bulk', 10, 1)).toBe(11);
        expect(stepPhasePercent('bulk', 0, -1)).toBe(0);
        expect(stepPhasePercent('cut', -18, -1)).toBe(-19);
        expect(stepPhasePercent('cut', -50, -1)).toBe(-50);
        expect(stepPhasePercent('cut', 0, 1)).toBe(0);
    });

    it('steps the allowed deviation ten kcal at a time, never below 0', () => {
        expect(stepRangeLimiter(100, 1)).toBe(110);
        expect(stepRangeLimiter(100, -1)).toBe(90);
        expect(stepRangeLimiter(5, -1)).toBe(0);
    });
});

describe('field sanitizers', () => {
    it('lets a percent field hold digits and one leading minus', () => {
        expect(sanitizePercentText('-1-5a%')).toBe('-15');
        expect(sanitizePercentText('2-0')).toBe('20');
    });

    it('lets a range field hold digits only', () => {
        expect(sanitizeRangeText('-1 50 kcal')).toBe('150');
    });
});

describe('resolvePhasePercent', () => {
    it('rounds and clamps a slider value', () => {
        expect(resolvePhasePercent('bulk', 12.6)).toBe(13);
        expect(resolvePhasePercent('cut', -63)).toBe(-50);
    });

    it('clamps a typed value and falls back to the default for an empty field', () => {
        expect(resolvePhasePercent('bulk', '99')).toBe(50);
        expect(resolvePhasePercent('cut', '')).toBe(-15);
        expect(resolvePhasePercent('cut', '-')).toBe(-15);
    });
});

describe('resolveRangeLimiter', () => {
    it('stores a typed limiter and falls back to the default for an empty field', () => {
        expect(resolveRangeLimiter('bulk', '250')).toBe(250);
        expect(resolveRangeLimiter('cut', '')).toBe(100);
    });
});

describe('sliderPercent', () => {
    it('follows the field, clamped, and rests on the stored value while it is empty', () => {
        expect(sliderPercent('bulk', '20', 10)).toBe(20);
        expect(sliderPercent('bulk', '90', 10)).toBe(50);
        expect(sliderPercent('cut', '', -20)).toBe(-20);
    });
});

describe('phaseCalories', () => {
    it('turns a percent into the day total and the change', () => {
        expect(phaseCalories(2500, 10)).toEqual({ total: 2750, change: 250 });
        expect(phaseCalories(2500, -15)).toEqual({ total: 2125, change: -375 });
    });
});

describe('toEditableSettings', () => {
    it('fills defaults when nothing is stored', () => {
        const settings = toEditableSettings(null);
        expect(settings.notifications).toBe(true);
        expect(settings.weekStartDay).toBe(DEFAULT_WEEK_START_DAY);
        expect(settings.startCountsPlanned).toBe(false);
        expect(settings.chameleonSounds).toBe(true);
        expect(settings.appSounds).toBe(true);
        expect(settings.restStartsSmall).toBe(false);
        expect(settings.phasePercents.cut).toBe(-15);
    });

    it('keeps stored values and rejects an impossible week day', () => {
        expect(toEditableSettings({ notifications: false, weekStartDay: 0 })).toMatchObject({ notifications: false, weekStartDay: 0 });
        expect(toEditableSettings({ weekStartDay: 9 }).weekStartDay).toBe(DEFAULT_WEEK_START_DAY);
        expect(toEditableSettings({ startCountsPlanned: true }).startCountsPlanned).toBe(true);
        expect(toEditableSettings({ startCountsPlanned: 'yes' }).startCountsPlanned).toBe(false);
        expect(toEditableSettings({ restStartsSmall: true }).restStartsSmall).toBe(true);
        expect(toEditableSettings({ chameleonSounds: false })).toMatchObject({ chameleonSounds: false, appSounds: true });
        expect(toEditableSettings({ appSounds: false })).toMatchObject({ chameleonSounds: true, appSounds: false });
    });
});

describe('mergeSettings', () => {
    it('changes one phase and keeps the other and every other setting', () => {
        const current = { ...normalizeProfileSettings(null), weekStartDay: 3 };
        const merged = mergeSettings(current, { phasePercents: { bulk: 20 } });
        expect(merged.phasePercents.bulk).toBe(20);
        expect(merged.phasePercents.cut).toBe(-15);
        expect(merged.weekStartDay).toBe(3);
    });

    it('merges a range limiter change', () => {
        const merged = mergeSettings(null, { rangeLimiters: { cut: 300 } });
        expect(merged.rangeLimiters).toMatchObject({ bulk: 100, cut: 300 });
    });
});

describe('userTdee', () => {
    it('is null while the profile or a weigh-in is missing', () => {
        expect(userTdee(null, weighIn)).toBeNull();
        expect(userTdee(profile, null)).toBeNull();
        expect(userTdee({ ...profile, height: 0 }, weighIn)).toBeNull();
    });

    it('is null when the day does not add up to 24 hours', () => {
        expect(userTdee({ ...profile, activities: { ...profile.activities!, sleep: 2 } }, weighIn)).toBeNull();
    });

    it('works out a positive TDEE from a complete profile', () => {
        expect(userTdee(profile, weighIn)).toBeGreaterThan(0);
    });
});

describe('stepProteinPerKg', () => {
    it('steps a tenth of a gram, within the allowed range (#323)', () => {
        expect(stepProteinPerKg(2.2, 1)).toBe(2.3);
        expect(stepProteinPerKg(1.6, -1)).toBe(1.5);
        expect(stepProteinPerKg(3.5, 1)).toBe(3.5);
        expect(stepProteinPerKg(1.0, -1)).toBe(1.0);
    });
});
